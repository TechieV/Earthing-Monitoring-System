import TrendChart from './TrendChart.jsx'
import { formatHour } from './dashboardUtils.js'

const TrendSection = ({ historySamples }) => {
  const earthResistanceValues = historySamples.map((item) => item.earth_resistance_ohms)
  const voltageValues = historySamples.map((item) => item.neutral_earth_voltage)
  const leakageValues = historySamples.map((item) => item.leakage_current_amps)

  return (
    <>
      <div className="chart-grid">
        <TrendChart
          title="Earth Resistance Trend"
          data={historySamples}
          valueKey="earth_resistance_ohms"
          lineColor="#2563eb"
          min={Math.min(...earthResistanceValues) - 1}
          max={Math.max(...earthResistanceValues) + 1}
        />
        <TrendChart
          title="Neutral-Earth Voltage Trend"
          data={historySamples}
          valueKey="neutral_earth_voltage"
          lineColor="#10b981"
          min={Math.min(...voltageValues) - 0.2}
          max={Math.max(...voltageValues) + 0.2}
        />
      </div>

      <div className="chart-grid" style={{ marginTop: '20px' }}>
        <TrendChart
          title="Leakage Current Trend"
          data={historySamples}
          valueKey="leakage_current_amps"
          lineColor="#f59e0b"
          min={Math.min(...leakageValues) - 0.01}
          max={Math.max(...leakageValues) + 0.01}
        />

        <div className="alert-panel">
          <h2>Hourly Data Snapshot</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Resistance (Ω)</th>
                <th>Voltage (V)</th>
                <th>Leakage (A)</th>
              </tr>
            </thead>
            <tbody>
              {historySamples.map((sample) => (
                <tr key={sample.timestamp_ms}>
                  <td>{formatHour(sample.timestamp_ms)}</td>
                  <td>{sample.earth_resistance_ohms.toFixed(1)}</td>
                  <td>{sample.neutral_earth_voltage.toFixed(2)}</td>
                  <td>{sample.leakage_current_amps.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default TrendSection
