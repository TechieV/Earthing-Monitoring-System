import { useState } from 'react'
import NavBar from './NavBar.jsx'
import OverviewSection from './OverviewSection.jsx'
import TrendSection from './TrendSection.jsx'
import AlertsSection from './AlertsSection.jsx'
import { latestSample, historySamples, metricDefinitions, recommendedParameters, navigationTabs, alertLogs } from './dashboardData.js'

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('Overview')

  return (
    <div className="dashboard">
      <NavBar
        navigationTabs={navigationTabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        deviceId={latestSample.device_id}
      />

      <header className="dashboard-header">
        <div>
          <h1 className="dashboard-title">EARTHING MONITORING</h1>
          <p className="dashboard-subtitle">
            Track live grounding and earth safety telemetry from remote field nodes. This dashboard highlights earth resistance, neutral-earth voltage,
            leakage current, soil moisture and other key metrics that protect people and equipment.
          </p>
        </div>
        <span className={`status-pill ${latestSample.alert_status.toLowerCase()}`}>
          {latestSample.alert_status}
        </span>
      </header>

      {activeTab === 'Overview' && (
        <OverviewSection
          latestSample={latestSample}
          metricDefinitions={metricDefinitions}
          historySamples={historySamples}
        />
      )}

      {activeTab === 'Trends' && <TrendSection historySamples={historySamples} />}

      {activeTab === 'Alerts' && (
        <AlertsSection alertStatus={latestSample.alert_status} alertLogs={alertLogs} />
      )}

      <div className="parameters-panel" style={{ marginTop: '24px' }}>
        <h2>Recommended Monitoring Parameters</h2>
        <p>
          In addition to the current telemetry, these grounding parameters are useful for a robust earthing inspection dashboard.
        </p>
        <ul className="parameters-list">
          {recommendedParameters.map((param) => (
            <li key={param.name}>
              <strong>{param.name}</strong>
              <span>{param.info}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default Dashboard
