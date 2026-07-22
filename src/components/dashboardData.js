export const latestSample = {
  device_id: 'EARTH-NODE-01',
  timestamp_ms: 1234567890000,
  soil_moisture_percent: 42.5,
  neutral_earth_voltage: 1.87,
  leakage_current_amps: 0.032,
  earth_resistance_ohms: 7.1,
  alert_status: 'OK',
  temperature_celsius: 28.4,
  battery_voltage: 12.4,
  ground_rod_status: 'Healthy',
  communication_status: 'Online',
}

export const historySamples = [
  { timestamp_ms: 1234567890000 - 1000 * 60 * 60 * 5, earth_resistance_ohms: 8.6, neutral_earth_voltage: 2.1, leakage_current_amps: 0.028, soil_moisture_percent: 40.1 },
  { timestamp_ms: 1234567890000 - 1000 * 60 * 60 * 4, earth_resistance_ohms: 8.0, neutral_earth_voltage: 2.0, leakage_current_amps: 0.03, soil_moisture_percent: 40.8 },
  { timestamp_ms: 1234567890000 - 1000 * 60 * 60 * 3, earth_resistance_ohms: 7.6, neutral_earth_voltage: 1.95, leakage_current_amps: 0.031, soil_moisture_percent: 41.2 },
  { timestamp_ms: 1234567890000 - 1000 * 60 * 60 * 2, earth_resistance_ohms: 7.2, neutral_earth_voltage: 1.9, leakage_current_amps: 0.032, soil_moisture_percent: 41.8 },
  { timestamp_ms: 1234567890000 - 1000 * 60 * 60 * 1, earth_resistance_ohms: 7.0, neutral_earth_voltage: 1.88, leakage_current_amps: 0.032, soil_moisture_percent: 42.2 },
  { timestamp_ms: 1234567890000, earth_resistance_ohms: 7.1, neutral_earth_voltage: 1.87, leakage_current_amps: 0.032, soil_moisture_percent: 42.5 },
]

export const metricDefinitions = [
  {
    title: 'Earth Resistance',
    value: latestSample.earth_resistance_ohms,
    unit: 'Ω',
    note: 'Safe range: 0–10 Ω',
    severity: latestSample.earth_resistance_ohms <= 10 ? 'green' : 'red',
  },
  {
    title: 'Neutral-Earth Voltage',
    value: latestSample.neutral_earth_voltage,
    unit: 'V',
    note: 'Should stay below 3 V in normal operation',
    severity: latestSample.neutral_earth_voltage <= 3 ? 'green' : 'orange',
  },
  {
    title: 'Leakage Current',
    value: latestSample.leakage_current_amps,
    unit: 'A',
    note: 'Monitor for abnormal leakage or insulation faults',
    severity: latestSample.leakage_current_amps <= 0.1 ? 'green' : 'orange',
  },
  {
    title: 'Soil Moisture',
    value: latestSample.soil_moisture_percent,
    unit: '%',
    note: 'Drier soil can increase earth resistance',
    severity: latestSample.soil_moisture_percent >= 30 ? 'green' : 'orange',
  },
  {
    title: 'Ambient Temperature',
    value: latestSample.temperature_celsius,
    unit: '°C',
    note: 'Temperature affects conductivity and sensor life',
    severity: latestSample.temperature_celsius <= 40 ? 'green' : 'orange',
  },
  {
    title: 'Battery Voltage',
    value: latestSample.battery_voltage,
    unit: 'V',
    note: 'Battery backup health indicator',
    severity: latestSample.battery_voltage >= 11.5 ? 'green' : 'orange',
  },
]

export const recommendedParameters = [
  { name: 'Earth Resistance', info: 'The primary safety metric for grounding systems.' },
  { name: 'Neutral-Earth Voltage', info: 'Detects potential differences between neutral and earth.' },
  { name: 'Leakage Current', info: 'Shows stray current that can indicate insulation faults.' },
  { name: 'Soil Moisture', info: 'Affects the electrical conductivity of the earth.' },
  { name: 'Ground Rod Temperature', info: 'Tracks overheating or thermal stress.' },
  { name: 'Battery Voltage', info: 'Power supply health for remote nodes.' },
  { name: 'Communication Status', info: 'Ensures the node remains connected and reporting.' },
  { name: 'Alert Status', info: 'Shows overall system health and alarm state.' },
]

export const navigationTabs = [
  { name: 'Overview', color: '#2563eb' },
  { name: 'Trends', color: '#14b8a6' },
  { name: 'Alerts', color: '#f59e0b' },
]

export const alertLogs = [
  {
    timestamp_ms: 1234567890000 - 1000 * 60 * 45,
    severity: 'Warning',
    message: 'Leakage current exceeded threshold',
    details: 'Leakage current rose to 0.12 A while neutral-earth voltage stayed stable.',
  },
  {
    timestamp_ms: 1234567890000 - 1000 * 60 * 90,
    severity: 'Info',
    message: 'Sensor communication restored',
    details: 'EARTH-NODE-01 reconnected after brief signal loss.',
  },
]
