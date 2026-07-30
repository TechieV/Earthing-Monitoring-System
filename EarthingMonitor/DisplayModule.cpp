#include "DisplayModule.h"
#include "Config.h"
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

static LiquidCrystal_I2C lcd(LCD_I2C_ADDR, LCD_COLS, LCD_ROWS);
static unsigned long lastSwitchTime = 0;
static uint8_t screenIndex = 0; // 0=Moisture, 1=Voltage, 2=Current, 3=Status
static bool firstRenderDone = false;

void initDisplay() {
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  lcd.init();
  lcd.backlight();
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Earthing Monitor");
  lcd.setCursor(0, 1);
  lcd.print("Booting...");
}

// Total screens in the cycle: 4 base screens, plus 1 more
// (Earth Resistance) automatically once that feature is enabled in
// Config.h. Kept as a single constant so nothing else has to be
// touched to bring the 5th screen online later.
#if ENABLE_EARTH_RESISTANCE
  #define DISPLAY_SCREEN_COUNT 5
#else
  #define DISPLAY_SCREEN_COUNT 4
#endif

static void renderScreen(uint8_t index,
                          float moisturePercent,
                          float groundVoltage,
                          float leakageCurrent,
                          float earthResistanceOhms,
                          const String& alertStatus) {
  lcd.clear();

  switch (index) {
    case 0:
      lcd.setCursor(0, 0);
      lcd.print("Soil Moisture:");
      lcd.setCursor(0, 1);
      lcd.print(moisturePercent, 1);
      lcd.print(" %");
      break;

    case 1:
      lcd.setCursor(0, 0);
      lcd.print("N-E Voltage:");
      lcd.setCursor(0, 1);
      lcd.print(groundVoltage, 2);
      lcd.print(" V");
      break;

    case 2:
      lcd.setCursor(0, 0);
      lcd.print("Leakage Curr:");
      lcd.setCursor(0, 1);
      lcd.print(leakageCurrent, 3);
      lcd.print(" A");
      break;

#if ENABLE_EARTH_RESISTANCE
    case 3:
      lcd.setCursor(0, 0);
      lcd.print("Earth Resist:");
      lcd.setCursor(0, 1);
      if (earthResistanceOhms == EARTH_RESISTANCE_NOT_AVAILABLE) {
        lcd.print("N/A");
      } else {
        lcd.print(earthResistanceOhms, 2);
        lcd.print(" ohm");
      }
      break;

    case 4:
#else
    case 3:
#endif
    default:
      lcd.setCursor(0, 0);
      lcd.print("System Status:");
      lcd.setCursor(0, 1);
      lcd.print(alertStatus);
      break;
  }
}

void updateDisplayNonBlocking(unsigned long currentMillis,
                               float moisturePercent,
                               float groundVoltage,
                               float leakageCurrent,
                               float earthResistanceOhms,
                               const String& alertStatus) {
  bool intervalElapsed = (currentMillis - lastSwitchTime) >= DISPLAY_CYCLE_INTERVAL_MS;

  if (!firstRenderDone || intervalElapsed) {
    lastSwitchTime = currentMillis;
    firstRenderDone = true;

    renderScreen(screenIndex, moisturePercent, groundVoltage,
                 leakageCurrent, earthResistanceOhms, alertStatus);

    screenIndex = (screenIndex + 1) % DISPLAY_SCREEN_COUNT;
  }
}
