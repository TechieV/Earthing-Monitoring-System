#ifndef CONFIG_H
#define CONFIG_H

#include <Arduino.h>

// =========================================================
//  NETWORK MODE SWITCH
// =========================================================
// This is the ONLY define you need to change to move from
// Wi-Fi to a W5500 Ethernet module later. NetworkSender.cpp
// reads this and swaps the transport (WiFiClient <-> EthernetClient)
// while all HTTP + encryption logic stays untouched.
#define NETWORK_MODE_WIFI      1
#define NETWORK_MODE_ETHERNET  2
#define NETWORK_MODE           NETWORK_MODE_WIFI

#if NETWORK_MODE == NETWORK_MODE_WIFI
  #define WIFI_SSID       "Monika Sarriwal’s iPhone"
  #define WIFI_PASSWORD   "00000000"
#endif

// =========================================================
//  BACKEND (FastAPI) ENDPOINT
// =========================================================
#define SERVER_HOST   "172.20.10.13"
#define SERVER_PORT   8000
#define SERVER_PATH   "/api/v1/telemetry"

#define DEVICE_ID     "EARTH-NODE-01"

// =========================================================+
//  SECURITY — AES-256-CBC
// =========================================================
// 32-byte (256-bit) key. Replace with your own securely
// generated key before deployment. NEVER reuse this sample key.
static const unsigned char AES_KEY_256[32] = {
  0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07,
  0x08,0x09,0x0A,0x0B,0x0C,0x0D,0x0E,0x0F,
  0x10,0x11,0x12,0x13,0x14,0x15,0x16,0x17,
  0x18,0x19,0x1A,0x1B,0x1C,0x1D,0x1E,0x1F
};

// 16-byte IV.
// NOTE (security caveat): this firmware uses a STATIC IV for
// simplicity, matching the fixed CBC scheme you specified. For a
// production deployment, generate a random 16-byte IV per message
// (esp_random()), prepend it (unencrypted) to the ciphertext before
// Base64 encoding, and have security.py read it back out — reusing
// one IV across many CBC messages leaks patterns between payloads.
static const unsigned char AES_IV_STATIC[16] = {
  0xAA,0xBB,0xCC,0xDD,0xEE,0xFF,0x00,0x11,
  0x22,0x33,0x44,0x55,0x66,0x77,0x88,0x99
};

// =========================================================
//  PIN MAP
// =========================================================
#define PIN_MOISTURE   32   // Capacitive Soil Moisture v2.0 (native 3.3V logic)
#define PIN_VOLTAGE    33   // ZMPT101B, stepped down via 2k/1k divider
#define PIN_CURRENT    34   // SCT-013-030 (1V built-in burden), 1.65V DC bias, NO external burden resistor
#define PIN_I2C_SDA    21
#define PIN_I2C_SCL    22

#define LCD_I2C_ADDR   0x27
#define LCD_COLS       16
#define LCD_ROWS       2

// =========================================================
//  CALIBRATION
// =========================================================
// Capacitive moisture sensor: raw ADC counts at 0% (dry air) and
// 100% (fully saturated in water). HIGHER raw = DRIER soil.
// Calibrate these two values per physical sensor unit.
#define MOISTURE_ADC_DRY     3000   // raw reading in open air
#define MOISTURE_ADC_WET     1200   // raw reading fully submerged

// ZMPT101B: multiplier converting the RMS measured at the divider
// output back into the real neutral-earth AC voltage. Divider ratio
// (2k+1k)/1k = 3.0, further folded in with the sensor's own gain.
// Tune against a calibrated multimeter / known AC source.
#define VOLTAGE_CALIBRATION_FACTOR   3.0

// SCT-013-030, 30A/1V variant, built-in burden resistor, NO external
// burden used in this circuit. EmonLib's ICAL represents Amps-per-Volt,
// so for a sensor whose full-scale output is 1V RMS at 30A RMS:
//   ICAL = 30.0 / 1.0 = 30.0
#define CURRENT_CALIBRATION_ICAL     30.0

// ESP32 ADC characteristics (used by voltage & current RMS math and
// to override EmonLib's AVR-centric defaults)
#define ADC_RESOLUTION_BITS   12
#define ADC_MAX_COUNTS        4096
#define ADC_REF_VOLTAGE       3.3

// =========================================================
//  ALERT THRESHOLDS
// =========================================================
#define THRESHOLD_LEAKAGE_CURRENT_A     0.1
#define THRESHOLD_GROUND_VOLTAGE_V      3.0
#define THRESHOLD_MOISTURE_PERCENT      25.0

// =========================================================
//  EARTH RESISTANCE (3-POLE / FALL-OF-POTENTIAL METHOD) — FUTURE
// =========================================================
// Set to 1 once the 3-pole measurement circuit is wired up AND the
// commented implementation in SensorEarthResistance.cpp has been
// uncommented and adapted to it. Leave at 0 until then - the rest of
// the firmware (JSON payload, display, alert logic) already checks
// this flag and safely no-ops around the feature while it's disabled,
// so nothing else needs to change to bring this online later.
#define ENABLE_EARTH_RESISTANCE   0

#if ENABLE_EARTH_RESISTANCE
  // --- Fill these in once the injection/sensing circuit is final ---
  // #define PIN_EARTH_TEST_DRIVE   25   // enables the AC test-current injector (C probe loop)
  // #define PIN_EARTH_SENSE        35   // senses the E-P voltage drop
  // #define EARTH_TEST_FREQUENCY_HZ    94.0  // off-mains-harmonic injection frequency
  // #define EARTH_TEST_CURRENT_MA      10.0  // known injected test current, in mA
  //
  // Typical acceptable earth resistance ceilings run 1-5 ohms for
  // critical/data-center earthing and up to ~25 ohms for general
  // electrical code minimums - confirm the right figure for your
  // site/standard before enabling this threshold.
  // #define THRESHOLD_EARTH_RESISTANCE_OHMS   5.0
#endif

// =========================================================
//  TIMING (non-blocking millis() intervals)
// =========================================================
#define SENSOR_EVAL_INTERVAL_MS    5000
#define DISPLAY_CYCLE_INTERVAL_MS  3000
#define NETWORK_SEND_INTERVAL_MS   5000

#endif // CONFIG_H
