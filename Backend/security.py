"""
security.py

Handles decryption of the AES-256-CBC + Base64 encoded telemetry payload
sent by the ESP32 firmware (see NetworkSender.cpp / Config.h on the
firmware side).

IMPORTANT: AES_KEY and AES_IV below MUST exactly match AES_KEY_256 and
AES_IV_STATIC in the ESP32's Config.h. If you rotate the key/IV on one
side, you must rotate it here too, or decryption will fail.

Security note (matches the caveat flagged in the firmware): this
implementation uses a STATIC IV shared across all messages, mirroring
the firmware's current design. This is simpler but weaker than a
per-message random IV. See `decrypt_payload_with_embedded_iv()` below
for a drop-in upgrade path if you later switch the firmware to prepend
a random IV to each ciphertext instead of using a fixed one.
"""

import base64
import json
from typing import Any, Dict

from Crypto.Cipher import AES

# =========================================================
# THESE MUST MATCH Config.h ON THE ESP32 EXACTLY
# =========================================================
AES_KEY: bytes = bytes([
    0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07,
    0x08, 0x09, 0x0A, 0x0B, 0x0C, 0x0D, 0x0E, 0x0F,
    0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17,
    0x18, 0x19, 0x1A, 0x1B, 0x1C, 0x1D, 0x1E, 0x1F,
])  # 32 bytes -> AES-256

AES_IV: bytes = bytes([
    0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF, 0x00, 0x11,
    0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88, 0x99,
])  # 16 bytes

AES_BLOCK_SIZE = 16


class DecryptionError(Exception):
    """Raised when a payload cannot be decrypted or parsed."""
    pass


def _pkcs7_unpad(data: bytes) -> bytes:
    """
    Removes PKCS#7 padding (as applied by the firmware's pkcs7Pad()).
    Validates the padding rather than blindly trusting it, since a
    malformed/forged ciphertext could otherwise produce garbage or
    an out-of-range slice.
    """
    if not data:
        raise DecryptionError("Cannot unpad empty data.")

    pad_len = data[-1]

    if pad_len < 1 or pad_len > AES_BLOCK_SIZE:
        raise DecryptionError("Invalid PKCS#7 padding length.")

    if len(data) < pad_len:
        raise DecryptionError("Padding length exceeds data length.")

    if data[-pad_len:] != bytes([pad_len]) * pad_len:
        raise DecryptionError("Invalid PKCS#7 padding bytes.")

    return data[:-pad_len]


def decrypt_payload(base64_ciphertext: str) -> Dict[str, Any]:
    """
    Decrypts a Base64-encoded AES-256-CBC ciphertext (as produced by
    the ESP32's encryptAndEncode()) back into the original telemetry
    dict.

    Raises DecryptionError on any failure (bad base64, bad padding,
    non-JSON plaintext, etc.) so the API layer can return a clean
    HTTP error instead of leaking a stack trace.
    """
    try:
        cipher_bytes = base64.b64decode(base64_ciphertext, validate=True)
    except Exception as exc:
        raise DecryptionError(f"Invalid Base64 payload: {exc}") from exc

    if len(cipher_bytes) == 0 or len(cipher_bytes) % AES_BLOCK_SIZE != 0:
        raise DecryptionError("Ciphertext length is not a multiple of the AES block size.")

    try:
        cipher = AES.new(AES_KEY, AES.MODE_CBC, iv=AES_IV)
        decrypted_padded = cipher.decrypt(cipher_bytes)
    except Exception as exc:
        raise DecryptionError(f"AES decryption failed: {exc}") from exc

    plaintext_bytes = _pkcs7_unpad(decrypted_padded)

    try:
        plaintext_str = plaintext_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise DecryptionError(f"Decrypted bytes are not valid UTF-8: {exc}") from exc

    try:
        payload = json.loads(plaintext_str)
    except json.JSONDecodeError as exc:
        raise DecryptionError(f"Decrypted text is not valid JSON: {exc}") from exc

    return payload


def decrypt_payload_with_embedded_iv(base64_ciphertext: str) -> Dict[str, Any]:
    """
    UPGRADE PATH (not used by default): if the firmware is changed to
    generate a random 16-byte IV per message and prepend it
    (unencrypted) to the ciphertext before Base64 encoding, use this
    function instead of decrypt_payload(). It reads the first 16
    bytes as the IV and decrypts the remainder, closing the
    static-IV weakness noted above.
    """
    try:
        raw = base64.b64decode(base64_ciphertext, validate=True)
    except Exception as exc:
        raise DecryptionError(f"Invalid Base64 payload: {exc}") from exc

    if len(raw) <= AES_BLOCK_SIZE or (len(raw) - AES_BLOCK_SIZE) % AES_BLOCK_SIZE != 0:
        raise DecryptionError("Ciphertext (with embedded IV) has invalid length.")

    iv, cipher_bytes = raw[:AES_BLOCK_SIZE], raw[AES_BLOCK_SIZE:]

    cipher = AES.new(AES_KEY, AES.MODE_CBC, iv=iv)
    decrypted_padded = cipher.decrypt(cipher_bytes)
    plaintext_bytes = _pkcs7_unpad(decrypted_padded)

    plaintext_str = plaintext_bytes.decode("utf-8")
    return json.loads(plaintext_str)
