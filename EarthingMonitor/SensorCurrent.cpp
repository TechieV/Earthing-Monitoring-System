#include "Config.h"

// IMPORTANT: EmonLib.h defaults to AVR assumptions (10-bit ADC, 5V ref).
// These overrides MUST be defined before including EmonLib.h so the
// library's internal RMS math matches the ESP32's actual 12-bit / 3.3V ADC.
#define ADC_BITS    ADC_RESOLUTION_BITS
#define ADC_COUNTS  ADC_MAX_COUNTS

#include <EmonLib.h>
#include "SensorCurrent.h"

static EnergyMonitor ctSensor;

void initCurrentSensor() {
  // CURRENT_CALIBRATION_ICAL = 30.0
  //
  // The SCT-013-030 (1V variant) has a burden resistor built into the
  // sensor housing itself and outputs exactly 1V RMS at 30A RMS primary
  // current. There is NO external burden resistor in this circuit, so
  // ICAL is simply the sensor's own Amps-per-Volt ratio: 30A / 1V = 30.0.
  // (This differs from bare CT + external burden setups, where ICAL is
  // derived from turns ratio / burden resistance instead.)
  ctSensor.current(PIN_CURRENT, CURRENT_CALIBRATION_ICAL);
}

float readLeakageCurrent() {
  // calcIrms(N): N = number of half-wave samples analyzed per call.
  // 1480 is EmonLib's standard default and gives a stable reading
  // within a few tens of milliseconds on the ESP32's ADC.
  double irms = ctSensor.calcIrms(1480);

  // Suppress sensor/ADC noise floor around zero current.
  if (irms < 0.01) {
    irms = 0.0;
  }

  return (float)irms;
}
