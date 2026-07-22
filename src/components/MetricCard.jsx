import { getSeverityClass } from './dashboardUtils.js'

const MetricCard = ({ metric }) => {
  const normalized = Math.min(100, Math.max(0, metric.value * (metric.unit === '%' ? 1 : 10)))

  return (
    <div className={`metric-card ${metric.severity}`}>
      <div>
        <h3>{metric.title}</h3>
        <div className="metric-value">
          {metric.value}
          <span className="metric-unit">{metric.unit}</span>
        </div>
      </div>
      <div>
        <div className="progress-bar">
          <span className={getSeverityClass(metric.severity)} style={{ width: `${normalized}%` }} />
        </div>
        <p className="metric-note">{metric.note}</p>
      </div>
    </div>
  )
}

export default MetricCard
