import { formatTimestamp, getAlertClass, getAlertLabel } from './dashboardUtils.js'

const AlertsSection = ({ alertStatus, alertLogs }) => {
  const alertClass = getAlertClass(alertStatus)
  const alertLabel = getAlertLabel(alertStatus)

  return (
    <>
      <div className="alert-panel">
        <h2>Current Alert Summary</h2>
        <div className="status-row">
          <span className={`alert-badge ${alertClass}`}>{alertLabel}</span>
          <p className="status-description">
            {alertLabel === 'Normal'
              ? 'No active alarms at the moment. Monitoring is operating normally.'
              : 'An issue has been detected. Review the alert logs below and take action.'}
          </p>
        </div>
      </div>

      <div className="chart-card" style={{ marginTop: '24px' }}>
        <h2>Alert Logs</h2>
        {alertLogs.length === 0 ? (
          <p className="secondary-text">No alerts or fault history recorded in the last 24 hours.</p>
        ) : (
          <ul className="alert-log-list">
            {alertLogs.map((log) => (
              <li key={log.timestamp_ms} className={`alert-log-item ${log.severity.toLowerCase()}`}>
                <div className="alert-log-meta">
                  <span className="alert-log-severity">{log.severity}</span>
                  <span>{formatTimestamp(log.timestamp_ms)}</span>
                </div>
                <strong>{log.message}</strong>
                <p className="secondary-text">{log.details}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

export default AlertsSection
