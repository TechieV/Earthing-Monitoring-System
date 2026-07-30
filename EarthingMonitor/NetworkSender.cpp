#include "NetworkSender.h"
#include "Config.h"

#include <string.h>
#include <mbedtls/aes.h>
#include <mbedtls/base64.h>

// =========================================================
// TRANSPORT LAYER
// This is the ONLY block that needs to change to swap Wi-Fi
// for a W5500 Ethernet module. Everything below
// (encryption, HTTP POST) only ever talks to the generic
// Arduino `Client` interface via HTTPClient::begin(Client&, url),
// which both WiFiClient and EthernetClient satisfy identically.
// =========================================================
#if NETWORK_MODE == NETWORK_MODE_WIFI
  #include <WiFi.h>
  #include <HTTPClient.h>
  static WiFiClient networkClient;

#elif NETWORK_MODE == NETWORK_MODE_ETHERNET
  // --- Migration path for W5500 (uncomment when wiring it up) ---
  // #include <Ethernet.h>
  // #include <HTTPClient.h>
  // static EthernetClient networkClient;
  // static byte macAddress[] = {0xDE, 0xAD, 0xBE, 0xEF, 0xFE, 0xED};
  #error "Ethernet transport selected but not yet implemented - see comments above."
#endif

void initNetwork() {
#if NETWORK_MODE == NETWORK_MODE_WIFI
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.print("Connecting to WiFi");
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && (millis() - start) < 15000) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi connected. IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("WiFi not connected yet - sendEncryptedPayload() will retry each cycle.");
  }

#elif NETWORK_MODE == NETWORK_MODE_ETHERNET
  // Ethernet.begin(macAddress); // DHCP
#endif
}

bool isNetworkConnected() {
#if NETWORK_MODE == NETWORK_MODE_WIFI
  return WiFi.status() == WL_CONNECTED;
#else
  return false;
#endif
}

// =========================================================
// SECURITY LAYER — AES-256-CBC + Base64
// =========================================================

// PKCS#7-pads `input` (inputLen bytes) into `output` up to a multiple
// of the 16-byte AES block size. Returns the padded length, or 0 if
// it would not fit in outputCapacity.
static size_t pkcs7Pad(const uint8_t* input, size_t inputLen,
                        uint8_t* output, size_t outputCapacity) {
  size_t padLen = 16 - (inputLen % 16);
  size_t totalLen = inputLen + padLen;

  if (totalLen > outputCapacity) return 0;

  memcpy(output, input, inputLen);
  for (size_t i = inputLen; i < totalLen; i++) {
    output[i] = (uint8_t)padLen;
  }
  return totalLen;
}

// Encrypts `plainText` with AES-256-CBC using the key/IV from
// Config.h, then Base64-encodes the ciphertext. Returns the Base64
// string, or "" on failure.
static String encryptAndEncode(const String& plainText) {
  const size_t MAX_PLAIN  = 512;
  const size_t MAX_PADDED = MAX_PLAIN + 16;

  if (plainText.length() >= MAX_PLAIN) {
    Serial.println("encryptAndEncode: payload too large for buffer.");
    return "";
  }

  uint8_t paddedInput[MAX_PADDED];
  size_t paddedLen = pkcs7Pad((const uint8_t*)plainText.c_str(),
                              plainText.length(),
                              paddedInput, MAX_PADDED);
  if (paddedLen == 0) {
    Serial.println("encryptAndEncode: padding failed.");
    return "";
  }

  uint8_t cipherText[MAX_PADDED];
  uint8_t ivCopy[16];
  memcpy(ivCopy, AES_IV_STATIC, 16); // mbedtls mutates the IV buffer in place

  mbedtls_aes_context aes;
  mbedtls_aes_init(&aes);

  int ret = mbedtls_aes_setkey_enc(&aes, AES_KEY_256, 256);
  if (ret != 0) {
    Serial.println("encryptAndEncode: AES key setup failed.");
    mbedtls_aes_free(&aes);
    return "";
  }

  ret = mbedtls_aes_crypt_cbc(&aes, MBEDTLS_AES_ENCRYPT, paddedLen,
                              ivCopy, paddedInput, cipherText);
  mbedtls_aes_free(&aes);

  if (ret != 0) {
    Serial.println("encryptAndEncode: AES encryption failed.");
    return "";
  }

  size_t base64Len = 0;
  uint8_t base64Buffer[MAX_PADDED * 2]; // Base64 expands ~1.34x; generous headroom

  ret = mbedtls_base64_encode(base64Buffer, sizeof(base64Buffer),
                               &base64Len, cipherText, paddedLen);
  if (ret != 0) {
    Serial.println("encryptAndEncode: Base64 encoding failed.");
    return "";
  }

  return String((char*)base64Buffer, base64Len);
}

// =========================================================
// APPLICATION LAYER — wrap payload and POST it
// =========================================================

bool sendEncryptedPayload(const String& jsonPayload) {
  if (!isNetworkConnected()) {
    Serial.println("sendEncryptedPayload: no network connection, skipping.");
    return false;
  }

  String base64Cipher = encryptAndEncode(jsonPayload);
  if (base64Cipher.length() == 0) {
    return false;
  }

  String requestBody = String("{\"encrypted_payload\":\"") + base64Cipher + "\"}";

  String url = String("http://") + SERVER_HOST + ":" + String(SERVER_PORT) + SERVER_PATH;

  HTTPClient http;
  http.begin(networkClient, url); // generic Client& - transport-agnostic
  http.addHeader("Content-Type", "application/json");

  int httpCode = http.POST(requestBody);
  bool success = (httpCode > 0 && httpCode < 300);

  if (success) {
    Serial.printf("sendEncryptedPayload: POST OK (HTTP %d)\n", httpCode);
  } else {
    Serial.printf("sendEncryptedPayload: POST failed (HTTP %d)\n", httpCode);
  }

  http.end();
  return success;
}
