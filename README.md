# EarthLink Monitoring Dashboard

A modern, responsive, industrial IoT web UI mockup for real-time earthing and ground resistance monitoring. Built with a focus on clean aesthetics, data visualization, and a professional, dark-mode user experience.

---

## 🖥️ Project Preview

![EarthLink Monitoring Dashboard](https://github.com/user-attachments/assets/e167385a-f10f-431a-ab61-689e4719c890)

---

## 🚀 Overview

This repository contains the design mockup and source code for the EarthLink Monitoring Dashboard, a tool designed for real-time visualization of earthing system health in industrial environments. The dashboard aggregates data from IoT sensors to provide immediate insights into critical metrics like ground resistance, voltage, and leakage current, enabling proactive maintenance and enhancing safety.

---

## ✨ Features

- **Responsive Design:** Optimized for various devices, from desktop monitors to tablets.
- **Real-Time Data (Simulated):** Visualizes live-streamed data from industrial IoT sensors.
- **Comprehensive Key Performance Indicators (KPIs):** Instant view of core metrics like Earth Resistance (Ω), Ground Voltage (V), and Leakage Current (mA).
- **Advanced Data Visualization:**
    - Line charts for analyzing trends over time.
    - Gauge charts for at-a-glance status of global resistance averages.
    - Interactive maps with status indicators (Green/Yellow/Red) for site monitoring.
- **Proactive Alerts:** A dedicated panel categorization alerts (Critical, Warning, Resolved) to ensure timely responses.
- **Device Health Management:** Detailed tables to track sensor health, maintenance, and battery levels.
- **Clean Industrial IoT Aesthetic:** A dark-mode theme designed for clarity and reduced eye strain in monitoring stations.

---

## 🎨 Design Aesthetics

- **Color Palette:**
    - Primary: Slate Blue (`#...`)
    - Secondary: Teal Green (`#...`)
    - Backgrounds/Surface: Dark Gray (`#...`) / Charcoal (`#...`)
- **Visual Style:** Modern, clean, professional, high-fidelity UI/UX with rounded components and subtle shadows.
- **Typography:** Inter Font Family (or similar modern sans-serif) for high readability.

---

## 🏗️ Technical Stack (Frontend)

*Note: This repository currently showcases the frontend design and structure. Backend integration can be implemented to handle real-time sensor data.*

- **HTML5:** For structured semantic markup.
- **CSS3 (SCSS):** Advanced styling, including responsive grid layouts and custom dark-mode styling.
- **JavaScript (ES6+):** (Optional, for interactivity) To handle dynamic elements, chart rendering, and data simulation.
- **Data Visualization Libraries:** D3.js or Chart.js (or equivalent) for rendering line, gauge, and map charts.
- **Mapping APIs:** Leaflet or Google Maps (or equivalent) for the interactive map panel.

---

## 📂 Project Structure

```bash
├── asset                   # Project images and icons
│   ├── favicon.ico
│   └── project_screenshot.png # High-fidelity dashboard screenshot
├── css                   # Stylesheets
│   └── main.css
├── js                    # JavaScript files
│   └── main.js
├── README.md               # Project documentation
└── index.html              # Main dashboard entry point
