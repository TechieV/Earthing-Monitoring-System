#ifndef SENSOR_VOLTAGE_H
#define SENSOR_VOLTAGE_H

#include <Arduino.h>

// Configures the analog pin for the ZMPT101B voltage sensor.
void initVoltageSensor();

// Samples the AC waveform on GPIO33 (post divider), computes the true
// RMS of the AC component, converts ADC counts -> volts at the pin,
// then scales through the divider + sensor calibration factor to
// return the actual neutral-earth voltage in volts.
float readGroundVoltage();

#endif // SENSOR_VOLTAGE_H
