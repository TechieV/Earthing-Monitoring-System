const NavBar = ({ navigationTabs, activeTab, onTabChange, deviceId }) => (
  <nav className="top-nav">
    <div>
      <strong>IAF</strong>
      <div className="project-label">Earthing Monitoring Project</div>
    </div>

    <div className="nav-tabs">
      {navigationTabs.map((tab) => (
        <button
          type="button"
          key={tab.name}
          className={`nav-tab ${activeTab === tab.name ? 'active' : ''}`}
          onClick={() => onTabChange(tab.name)}
          style={activeTab === tab.name ? { borderColor: tab.color, color: tab.color } : {}}
        >
          <span className="tab-color-dot" style={{ background: tab.color }} />
          {tab.name}
        </button>
      ))}
    </div>

    <div className="project-label">Live Node: {deviceId}</div>
  </nav>
)

export default NavBar
