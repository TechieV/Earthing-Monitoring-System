"""
main.py

Digital Earthing Monitoring System — Backend (Tier 2 of 3)

Endpoints:
  POST /api/v1/telemetry           <- ESP32 posts {"encrypted_payload": "<base64>"}
  GET  /api/v1/telemetry/latest     -> most recent decrypted reading
  GET  /api/v1/telemetry/history    -> recent decrypted readings (ring buffer)
  GET  /api/v1/health                -> simple liveness check

Run with:
  uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

from collections import deque
from datetime import datetime, timezone
from typing import Deque, Dict, List, Optional

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from security import DecryptionError, decrypt_payload

# =========================================================
# App setup
# =========================================================
app = FastAPI(
    title="Digital Earthing Monitoring System API",
    description="Receives AES-256 encrypted telemetry from an ESP32 earthing monitor "
                "and serves decrypted readings to the dashboard.",
    version="1.0.0",
)

# CORS: allow the Vite dev server (and your deployed frontend origin) to
# poll this API from the browser. Tighten `allow_origins` in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite dev server default
        "http://127.0.0.1:5173",
        "*",                       # TODO: replace "*" with your real frontend origin in production
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================================================
# In-memory storage
# =========================================================
# The frontend keeps its own historical array in the browser (per the
# spec), but we keep a small server-side ring buffer too, so a
# freshly-opened dashboard tab has some immediate history instead of
# starting empty.
HISTORY_MAX_LEN = 500
telemetry_history: Deque[Dict] = deque(maxlen=HISTORY_MAX_LEN)
latest_reading: Optional[Dict] = None


# =========================================================
# Request/response models
# =========================================================
class EncryptedTelemetryIn(BaseModel):
    encrypted_payload: str = Field(
        ...,
        description="Base64-encoded AES-256-CBC ciphertext produced by the ESP32.",
    )


class TelemetryReading(BaseModel):
    device_id: str
    timestamp_ms: int
    soil_moisture_percent: float
    neutral_earth_voltage: float
    leakage_current_amps: float
    alert_status: str
    received_at: str  # server-side ISO8601 timestamp, added on ingest


class TelemetryAck(BaseModel):
    status: str
    received_at: str


class HistoryResponse(BaseModel):
    count: int
    readings: List[TelemetryReading]


# =========================================================
# Endpoints
# =========================================================
@app.get("/api/v1/health", tags=["health"])
def health_check():
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}


@app.post(
    "/api/v1/telemetry",
    response_model=TelemetryAck,
    status_code=status.HTTP_201_CREATED,
    tags=["telemetry"],
)
def ingest_telemetry(payload: EncryptedTelemetryIn):
    """
    Called by the ESP32 every ~5 seconds. Decrypts the Base64/AES-256
    payload, validates its shape, and stores it as the latest reading.
    """
    global latest_reading

    try:
        decrypted = decrypt_payload(payload.encrypted_payload)
    except DecryptionError as exc:
        # 400, not 500: this is a client (payload) problem, not a server bug.
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to decrypt telemetry payload: {exc}",
        ) from exc

    required_fields = {
        "device_id",
        "timestamp_ms",
        "soil_moisture_percent",
        "neutral_earth_voltage",
        "leakage_current_amps",
        "alert_status",
    }
    missing = required_fields - decrypted.keys()
    if missing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Decrypted payload missing required fields: {sorted(missing)}",
        )

    reading = {
        **decrypted,
        "received_at": datetime.now(timezone.utc).isoformat(),
    }

    latest_reading = reading
    telemetry_history.append(reading)

    return TelemetryAck(status="accepted", received_at=reading["received_at"])


@app.get("/api/v1/telemetry/latest", response_model=TelemetryReading, tags=["telemetry"])
def get_latest_telemetry():
    """
    Polled by the React dashboard every 5 seconds.
    """
    if latest_reading is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No telemetry received yet.",
        )
    return latest_reading


@app.get("/api/v1/telemetry/history", response_model=HistoryResponse, tags=["telemetry"])
def get_telemetry_history(limit: int = 100):
    """
    Returns up to `limit` most recent readings from the in-memory ring
    buffer, oldest first, so charts can seed themselves on page load.
    """
    limit = max(1, min(limit, HISTORY_MAX_LEN))
    recent = list(telemetry_history)[-limit:]
    return HistoryResponse(count=len(recent), readings=recent)
