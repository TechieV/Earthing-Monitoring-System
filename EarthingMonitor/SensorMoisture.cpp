#include "SensorMoisture.h"
#include "Config.h"

void initMoistureSensor() {
  pinMode(PIN_MOISTURE, INPUT);
}

float readMoisturePercent() {
  // Capacitive Soil Moisture Sensor v2.0 is native 3.3V logic, so it
  // connects directly to the ESP32 ADC with no divider needed.
  const int SAMPLES = 10;
  long sum = 0;

  for (int i = 0; i < SAMPLES; i++) {
    sum += analogRead(PIN_MOISTURE);
    delayMicroseconds(200); // brief settle time between samples
  }

  float rawAvg = (float)sum / SAMPLES;

  // HIGHER raw ADC reading = DRIER soil for this sensor type, so the
  // mapping is inverted: DRY (high raw) -> 0%, WET (low raw) -> 100%.
  float percent = (float)(MOISTURE_ADC_DRY - rawAvg) /
                   (float)(MOISTURE_ADC_DRY - MOISTURE_ADC_WET) * 100.0f;

  if (percent < 0.0f)   percent = 0.0f;
  if (percent > 100.0f) percent = 100.0f;

  return percent;
}
