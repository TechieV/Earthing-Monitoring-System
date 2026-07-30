#ifndef SENSOR_MOISTURE_H
#define SENSOR_MOISTURE_H

#include <Arduino.h>

// Configures the analog pin for the capacitive soil moisture sensor.
void initMoistureSensor();

// Returns soil moisture as a percentage (0.0 - 100.0), averaged over
// a small number of samples for stability. Higher raw ADC = drier soil.
float readMoisturePercent();

#endif // SENSOR_MOISTURE_H
