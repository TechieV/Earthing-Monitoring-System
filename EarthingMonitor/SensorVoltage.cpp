#include "SensorVoltage.h"
#include "Config.h"
#include <math.h>

void initVoltageSensor() {
  pinMode(PIN_VOLTAGE, INPUT);
}

float readGroundVoltage() {
  // 40ms window covers 2 full cycles at 50Hz (or ~2.4 cycles at 60Hz),
  // enough for a stable RMS estimate without blocking the 5s eval loop
  // meaningfully (total ~80ms across both passes below).
  const unsigned long SAMPLE_WINDOW_US = 40000UL;

  // --- Pass 1: find the DC bias (midpoint) of the waveform ---
  unsigned long startTime = micros();
  double sum = 0.0;
  unsigned long sampleCount = 0;

  while ((micros() - startTime) < SAMPLE_WINDOW_US) {
    sum += analogRead(PIN_VOLTAGE);
    sampleCount++;
  }
  if (sampleCount == 0) return 0.0f;
  double meanRaw = sum / sampleCount;

  // --- Pass 2: compute RMS of the AC component around that bias ---
  startTime = micros();
  double sumSquares = 0.0;
  sampleCount = 0;

  while ((micros() - startTime) < SAMPLE_WINDOW_US) {
    double acComponent = (double)analogRead(PIN_VOLTAGE) - meanRaw;
    sumSquares += acComponent * acComponent;
    sampleCount++;
  }
  if (sampleCount == 0) return 0.0f;

  double rmsCounts = sqrt(sumSquares / sampleCount);

  // Convert ADC counts -> volts present at the ESP32 pin
  double rmsVoltsAtPin = (rmsCounts / (double)ADC_MAX_COUNTS) * ADC_REF_VOLTAGE;

  // Scale back up through the 2k/1k divider + sensor gain
  double actualVoltage = rmsVoltsAtPin * VOLTAGE_CALIBRATION_FACTOR;

  return (float)actualVoltage;
}
