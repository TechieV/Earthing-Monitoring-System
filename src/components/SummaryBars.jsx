const SummaryBars = ({ sample }) => {
  const bars = [
    { label: 'Earth Resistance', value: sample.earth_resistance_ohms, unit: 'Ω', width: Math.min(100, (sample.earth_resistance_ohms / 20) * 100), cssClass: 'metric-bar-resistance' },
    { label: 'Neutral-Earth Voltage', value: sample.neutral_earth_voltage, unit: 'V', width: Math.min(100, (sample.neutral_earth_voltage / 5) * 100), cssClass: 'metric-bar-voltage' },
    { label: 'Leakage Current', value: sample.leakage_current_amps, unit: 'A', width: Math.min(100, (sample.leakage_current_amps / 0.2) * 100), cssClass: 'metric-bar-leakage' },
    { label: 'Soil Moisture', value: sample.soil_moisture_percent, unit: '%', width: Math.min(100, sample.soil_moisture_percent), cssClass: 'metric-bar-moisture' },
  ]

  return (
    <div className="chart-card">
      <h2>Live Metric Summary</h2>
      <ul className="metric-bar-list">
        {bars.map((bar) => (
          <li className="metric-bar-item" key={bar.label}>
            <div className="metric-bar-label">
              <span>{bar.label}</span>
              <span>{bar.value} {bar.unit}</span>
            </div>
            <div className="metric-bar-track">
              <div className={`metric-bar-progress ${bar.cssClass}`} style={{ width: `${bar.width}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default SummaryBars
