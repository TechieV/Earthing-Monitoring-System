import MetricCard from './MetricCard.jsx'
import SummaryBars from './SummaryBars.jsx'
import TrendChart from './TrendChart.jsx'
import { formatTimestamp } from './dashboardUtils.js'

const OverviewSection = ({ latestSample, metricDefinitions, historySamples }) => {
  const earthResistanceValues = historySamples.map((item) => item.earth_resistance_ohms)

  return (
    <>
      <div className="cards-row">
        <div className="overview-card">
          <h3>Device</h3>
          <p>{latestSample.device_id}</p>
          <p className="secondary-text">Connected node identifier.</p>
        </div>

        <div className="overview-card">
          <h3>Last Update</h3>
          <p>{formatTimestamp(latestSample.timestamp_ms)}</p>
          <p className="secondary-text">Most recent telemetry timestamp from the device.</p>
        </div>

        <div className="overview-card">
          <h3>System Status</h3>
          <p>{latestSample.communication_status}</p>
          <p className="secondary-text">Communication status between the node and dashboard.</p>
        </div>

        <div className="overview-card">
          <h3>Ground Rod</h3>
          <p>{latestSample.ground_rod_status}</p>
          <p className="secondary-text">Inspection and hardware condition overview.</p>
        </div>
      </div>

      <div className="metrics-grid">
        {metricDefinitions.map((metric) => (
          <MetricCard key={metric.title} metric={metric} />
        ))}
      </div>

      <div className="chart-grid">
        <SummaryBars sample={latestSample} />
        <TrendChart
          title="Earth Resistance Trend"
          data={historySamples}
          valueKey="earth_resistance_ohms"
          lineColor="#2563eb"
          min={Math.min(...earthResistanceValues) - 1}
          max={Math.max(...earthResistanceValues) + 1}
        />
      </div>
    </>
  )
}

export default OverviewSection
