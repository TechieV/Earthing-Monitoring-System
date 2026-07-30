/*
 * EarthingMonitor.ino
 * Digital Earthing Monitoring System — ESP32 Firmware (Tier 1 of 3)
 *
 * Required libraries (Library Manager):
 *   - ArduinoJson (Benoit Blanchon)
 *   - LiquidCrystal I2C (Frank de Brabander / Marco Schwartz fork)
 *   - EmonLib (OpenEnergyMonitor)
 * Built into the ESP32 core (no install needed):
 *   - WiFi.h, HTTPClient.h, Wire.h, mbedtls/aes.h, mbedtls/base64.h
 *
 * Architecture: strictly modular. This file only orchestrates —
 * all sensor math, display logic, and network/security logic live
 * in their own .h/.cpp pairs.
 */

#include <Arduino.h>
#include <ArduinoJson.h>

#include "Config.h"
#include "SensorMoisture.h"
#include "SensorVoltage.h"
#include "SensorCurrent.h"
#include "SensorEarthResistance.h"   // future: 3-pole earth resistance (see Config.h + SensorEarthResistance.cpp)
#include "DisplayModule.h"
#include "NetworkSender.h"

// ---- Shared latest-reading state (updated every SENSOR_EVAL_INTERVAL_MS) ----
static float  g_moisturePercent    = 0.0f;
static float  g_groundVoltage      = 0.0f;
static float  g_leakageCurrent     = 0.0f;
// Future: 3-pole earth resistance reading, in Ohms. Stays at the
// "not available" sentinel until ENABLE_EARTH_RESISTANCE is turned on
// in Config.h and the real measurement code is uncommented in
// SensorEarthResistance.cpp - see that file for the full explanation.
static float  g_earthResistanceOhms = EARTH_RESISTANCE_NOT_AVAILABLE;
static String g_alertStatus        = "OK";

// ---- Non-blocking scheduling state ----
static unsigned long lastEvalTime          = 0;
static unsigned long lastNetworkSendTime   = 0;

// Evaluates the alert priority: leakage current > ground voltage >
// [earth resistance, future] > soil moisture > OK.
static String evaluateAlertStatus(float leakageCurrent,
                                   float groundVoltage,
                                   float moisturePercent,
                                   float earthResistanceOhms) {
  if (leakageCurrent > THRESHOLD_LEAKAGE_CURRENT_A) {
    return "CRITICAL_LEAKAGE";
  }
  if (groundVoltage > THRESHOLD_GROUND_VOLTAGE_V) {
    return "HIGH_GROUND_RESISTANCE";
  }

#if ENABLE_EARTH_RESISTANCE
  // Placed after ground voltage / before moisture in priority - a high
  // earth resistance reading indicates the electrode itself is failing
  // to dissipate fault current, which is a more direct safety concern
  // than moisture alone. Reconsider this ordering if your site's risk
  // model differs.
  if (earthResistanceOhms != EARTH_RESISTANCE_NOT_AVAILABLE &&
      earthResistanceOhms > THRESHOLD_EARTH_RESISTANCE_OHMS) {
    return "HIGH_EARTH_RESISTANCE";
  }
#else
  (void)earthResistanceOhms; // unused while the feature is disabled
#endif

  if (moisturePercent < THRESHOLD_MOISTURE_PERCENT) {
    return "LOW_MOISTURE";
  }
  return "OK";
}

// Builds the plaintext JSON that gets AES-256 encrypted before sending.
static String buildJsonPayload() {
  StaticJsonDocument<256> doc;

  doc["device_id"]             = DEVICE_ID;
  doc["timestamp_ms"]          = millis();
  doc["soil_moisture_percent"] = roundf(g_moisturePercent * 100) / 100.0f;
  doc["neutral_earth_voltage"] = roundf(g_groundVoltage * 100) / 100.0f;
  doc["leakage_current_amps"]  = roundf(g_leakageCurrent * 1000) / 1000.0f;

  // Future: only include earth_resistance_ohms once a real measurement
  // exists, so older backend/frontend builds that don't expect this
  // field keep working untouched (see main.py's Optional field and
  // App.jsx's null-safe rendering on the other two tiers).
  if (g_earthResistanceOhms != EARTH_RESISTANCE_NOT_AVAILABLE) {
    doc["earth_resistance_ohms"] = roundf(g_earthResistanceOhms * 100) / 100.0f;
  }

  doc["alert_status"]          = g_alertStatus;

  String output;
  serializeJson(doc, output);
  return output;
}

void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("\n=== Digital Earthing Monitoring System ===");

  initMoistureSensor();
  initVoltageSensor();
  initCurrentSensor();
  initEarthResistanceSensor(); // future: safe no-op until ENABLE_EARTH_RESISTANCE is set in Config.h
  initDisplay();
  initNetwork();

  unsigned long now = millis();
  lastEvalTime = now;
  lastNetworkSendTime = now;
}

void loop() {
  unsigned long now = millis();

  // ---- 1) Sensor read + alert evaluation: every 5 seconds ----
  if (now - lastEvalTime >= SENSOR_EVAL_INTERVAL_MS) {
    lastEvalTime = now;

    g_moisturePercent     = readMoisturePercent();
    g_groundVoltage       = readGroundVoltage();
    g_leakageCurrent      = readLeakageCurrent();
    g_earthResistanceOhms = readEarthResistanceOhms(); // future: returns sentinel until enabled

    g_alertStatus = evaluateAlertStatus(g_leakageCurrent,
                                         g_groundVoltage,
                                         g_moisturePercent,
                                         g_earthResistanceOhms);

    Serial.printf("Moisture: %.1f%% | Voltage: %.2fV | Current: %.3fA | Status: %s\n",
                  g_moisturePercent, g_groundVoltage,
                  g_leakageCurrent, g_alertStatus.c_str());

#if ENABLE_EARTH_RESISTANCE
    if (g_earthResistanceOhms != EARTH_RESISTANCE_NOT_AVAILABLE) {
      Serial.printf("Earth Resistance: %.2f ohms\n", g_earthResistanceOhms);
    }
#endif
  }

  // ---- 2) LCD screen cycling: every 3 seconds, fully non-blocking ----
  updateDisplayNonBlocking(now, g_moisturePercent, g_groundVoltage,
                            g_leakageCurrent, g_earthResistanceOhms,
                            g_alertStatus);

  // ---- 3) Encrypted telemetry POST: every 5 seconds ----
  if (now - lastNetworkSendTime >= NETWORK_SEND_INTERVAL_MS) {
    lastNetworkSendTime = now;

    String jsonPayload = buildJsonPayload();
    sendEncryptedPayload(jsonPayload);
  }
}
