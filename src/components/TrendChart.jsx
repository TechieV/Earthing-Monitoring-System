import { buildLinePath, formatHour, normalizeSeries } from './dashboardUtils.js'

const TrendChart = ({ title, data, valueKey, lineColor, max, min }) => {
  const values = data.map((item) => item[valueKey])
  const normalized = normalizeSeries(values, min, max)
  const path = buildLinePath(normalized, 300, 220)

  return (
    <div className="chart-card">
      <h2>{title}</h2>
      <div className="chart-area">
        <svg className="chart-svg" viewBox="0 0 300 220" aria-label={`${title} trend chart`}>
          <path d={path} fill="none" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
          {normalized.map((value, index) => {
            const x = 20 + index * ((300 - 40) / (normalized.length - 1))
            const y = 220 - 20 - value * (220 - 40)
            return <circle key={index} cx={x} cy={y} r="4" fill={lineColor} />
          })}
          <text x="16" y="20" fill="#334e68" fontSize="12">{min}</text>
          <text x="16" y="212" fill="#334e68" fontSize="12">{max}</text>
        </svg>
      </div>
      <div className="chart-legend">
        {data.map((item) => (
          <span key={item.timestamp_ms}>{formatHour(item.timestamp_ms)}</span>
        ))}
      </div>
    </div>
  )
}

export default TrendChart
