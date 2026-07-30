#ifndef DISPLAY_MODULE_H
#define DISPLAY_MODULE_H

#include <Arduino.h>

// Initializes the I2C 16x2 LCD (PCF8574 backpack).
void initDisplay();

// Call every loop() iteration with the current millis() and latest
// readings. Internally cycles through 4 screens (Moisture, Voltage,
// Current, Status) every DISPLAY_CYCLE_INTERVAL_MS, entirely
// non-blocking. A 5th screen (Earth Resistance) is automatically
// added to the cycle once ENABLE_EARTH_RESISTANCE is turned on in
// Config.h - no other call site needs to change.
void updateDisplayNonBlocking(unsigned long currentMillis,
                               float moisturePercent,
                               float groundVoltage,
                               float leakageCurrent,
                               float earthResistanceOhms,
                               const String& alertStatus);

#endif // DISPLAY_MODULE_H
