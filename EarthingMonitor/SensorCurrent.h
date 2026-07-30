#ifndef SENSOR_CURRENT_H
#define SENSOR_CURRENT_H

#include <Arduino.h>

// Initializes EmonLib for the SCT-013-030 (30A/1V, built-in burden,
// no external burden resistor) on GPIO34.
void initCurrentSensor();

// Returns RMS leakage current in Amps.
float readLeakageCurrent();

#endif // SENSOR_CURRENT_H
