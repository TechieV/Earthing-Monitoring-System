let API_BASE = document.getElementById('apiBaseInput').value.trim();
const LATEST_PATH = '/api/v1/telemetry/latest';
const HISTORY_PATH = '/api/v1/telemetry/history';
const POLL_LATEST_MS = 5000;
const POLL_HISTORY_MS = 60000;

const LIMITS = {
  voltage: { warn: 1.0, max: 2.0 },   // volts, neutral-earth voltage
  leakage: { warn: 0.15, max: 0.30 },  // amps, leakage current
  gaugeMax: 0.30                         // gauge full-scale (amps)
};

const fetchHeaders = { 'ngrok-skip-browser-warning': 'true', 'Accept': 'application/json' };

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
function fmt(n, digits = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Number(n).toFixed(digits);
}
function statusClass(status) {
  if (!status) return 'unknown';
  const s = String(status).toUpperCase();
  if (s === 'OK') return 'ok';
  if (s.includes('WARN')) return 'warn';
  if (s.includes('FAULT') || s.includes('ALERT') || s.includes('CRIT')) return 'fault';
  return 'unknown';
}
function pct(value, max) {
  if (value === null || value === undefined || Number.isNaN(value) || !max) return 0;
  return Math.max(0, Math.min(100, (value / max) * 100));
}
function barColor(value, limits) {
  if (value === null || value === undefined || Number.isNaN(value)) return 'var(--text-faint)';
  if (value >= limits.max) return 'var(--fault-red)';
  if (value >= limits.warn) return 'var(--warning-amber)';
  return 'var(--safety-green)';
}
function parseTime(record) {
  // received_at is the real wall-clock timestamp from the server.
  // timestamp_ms is the ESP32's uptime counter (ms since boot), NOT an epoch time — never use it as a date.
  if (record.received_at) {
    const t = new Date(record.received_at);
    if (!isNaN(t.getTime())) return t;
  }
  return new Date();
}
function timeLabel(d) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// normalize whatever shape the /history endpoint returns into a flat array
function extractRecords(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const key of ['readings', 'data', 'history', 'records', 'items', 'results']) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

// ---------------------------------------------------------------
// Clock
// ---------------------------------------------------------------
function tickClock() {
  document.getElementById('clock').textContent = timeLabel(new Date());
}
setInterval(tickClock, 1000);
tickClock();

// ---------------------------------------------------------------
// Connection state
// ---------------------------------------------------------------
function setConnected(ok, message) {
  const led = document.getElementById('connLed');
  const text = document.getElementById('connText');
  led.className = 'led ' + (ok ? 'live' : 'down');
  text.textContent = message || (ok ? 'Live' : 'Disconnected');
}
function showError(msg) {
  const el = document.getElementById('errorBanner');
  if (!msg) { el.classList.remove('show'); el.innerHTML = ''; return; }
  el.classList.add('show');
  el.innerHTML = msg;
}

// ---------------------------------------------------------------
// Hero / readouts / gauge update
// ---------------------------------------------------------------
function updateHero(d) {
  document.getElementById('deviceId').textContent = d.device_id || '—';
  document.getElementById('lastUpdate').textContent = timeLabel(parseTime(d));

  const badge = document.getElementById('statusBadge');
  const cls = statusClass(d.alert_status);
  badge.className = 'status-badge ' + cls;
  badge.textContent = d.alert_status || 'Unknown';

  const v = Number(d.neutral_earth_voltage ?? NaN);
  const i = Number(d.leakage_current_amps ?? NaN);
  const m = Number(d.soil_moisture_percent ?? NaN);

  document.getElementById('rVoltage').textContent = fmt(v, 2);
  document.getElementById('rLeakage').textContent = fmt(i, 3);
  document.getElementById('rMoisture').textContent = fmt(m, 0);

  const vBar = document.getElementById('rVoltageBar');
  vBar.style.width = pct(v, LIMITS.voltage.max) + '%';
  vBar.style.background = barColor(v, LIMITS.voltage);

  const iBar = document.getElementById('rLeakageBar');
  iBar.style.width = pct(i, LIMITS.leakage.max) + '%';
  iBar.style.background = barColor(i, LIMITS.leakage);

  const mBar = document.getElementById('rMoistureBar');
  mBar.style.width = pct(m, 100) + '%';
  mBar.style.background = 'var(--copper-bright)';

  updateGauge('gaugeNeedle', 'gaugeValue', i, LIMITS.gaugeMax, 3, 'A');
  updateGauge('gaugeNeedleMoisture', 'gaugeValueMoisture', m, 100, 0, '%');
}

function updateGauge(needleId, valueId, current, max, digits, unit) {
  const needle = document.getElementById(needleId);
  const val = document.getElementById(valueId);
  if (current === null || current === undefined || Number.isNaN(current)) {
    val.textContent = '— ' + unit;
    return;
  }
  const clamped = Math.max(0, Math.min(max, current));
  const ratio = clamped / max;
  const angle = -90 + ratio * 180; // -90deg (left) to +90deg (right)
  needle.style.transform = 'rotate(' + angle + 'deg)';
  val.textContent = fmt(current, digits) + ' ' + unit;
}

// ---------------------------------------------------------------
// Fetch: latest
// ---------------------------------------------------------------
// Does the actual request and returns rich diagnostic info instead of throwing blindly,
// so we can tell the user exactly what happened (network block, CORS, HTML page, bad JSON, etc).
async function diagnosticFetch(url) {
  let res;
  try {
    res = await fetch(url, { headers: fetchHeaders, cache: 'no-store' });
  } catch (networkErr) {
    // fetch() throws a generic TypeError for: DNS failure, tunnel offline, CORS block, mixed-content block.
    return {
      ok: false,
      stage: 'network',
      message: networkErr.message,
      hint: 'The browser could not complete the request at all. Most common causes: (1) the ngrok tunnel / ESP32 server is offline, ' +
        '(2) the server is not sending CORS headers (Access-Control-Allow-Origin) so the browser blocked it silently, or ' +
        '(3) this page is open as a file:// URL instead of http://.'
    };
  }
  const contentType = res.headers.get('content-type') || '(none)';
  const text = await res.text();
  let json = null, parseError = null;
  try { json = JSON.parse(text); } catch (e) { parseError = e.message; }

  if (!res.ok) {
    return { ok: false, stage: 'http', status: res.status, contentType, raw: text.slice(0, 400), message: 'Server responded with HTTP ' + res.status };
  }
  if (parseError) {
    const looksLikeNgrokWarning = /ngrok/i.test(text) && /(warning|visit site|continue)/i.test(text);
    return {
      ok: false, stage: 'parse', status: res.status, contentType, raw: text.slice(0, 400),
      message: looksLikeNgrokWarning
        ? 'Got ngrok\'s browser-warning interstitial page instead of JSON.'
        : 'Response was not valid JSON.',
      hint: looksLikeNgrokWarning
        ? 'Your ngrok plan/config is still showing the interstitial even with the skip header. Run ngrok with a paid/verified account, or add the header server-side, or use a custom domain.'
        : 'Check that this endpoint actually returns JSON and not an HTML error/login page.'
    };
  }
  return { ok: true, status: res.status, contentType, data: json };
}

async function fetchLatest() {
  const result = await diagnosticFetch(API_BASE + LATEST_PATH);
  if (result.ok) {
    updateHero(result.data);
    setConnected(true, 'Live');
    showError(null);
    prependLog(result.data);
    return;
  }
  setConnected(false, 'Disconnected');
  renderDiagnostic('latest', API_BASE + LATEST_PATH, result);
}

function renderDiagnostic(label, url, result) {
  let html = '<b>' + label + ' request failed</b> — <code>' + url + '</code><br>' + result.message;
  if (result.status !== undefined) html += ' &nbsp;<span style="color:var(--text-dim)">(HTTP ' + result.status + ', content-type: ' + result.contentType + ')</span>';
  if (result.hint) html += '<br><span style="color:var(--text-dim)">' + result.hint + '</span>';
  if (result.raw) html += '<br><br><b>Raw response (first 400 chars):</b><pre style="white-space:pre-wrap;background:rgba(0,0,0,0.25);padding:10px;border-radius:6px;margin:6px 0 0;font-size:11px;overflow:auto;">' + result.raw.replace(/</g, '&lt;') + '</pre>';
  showError(html);
}

// ---------------------------------------------------------------
// Recent log (built from live polling, most recent first)
// ---------------------------------------------------------------
const MAX_LOG_ROWS = 25;
let logRows = [];
function prependLog(d) {
  logRows.unshift(d);
  if (logRows.length > MAX_LOG_ROWS) logRows.pop();
  renderLog();
}
function renderLog() {
  const body = document.getElementById('logBody');
  const empty = document.getElementById('logEmpty');
  document.getElementById('logCount').textContent = logRows.length + ' record' + (logRows.length === 1 ? '' : 's');
  if (!logRows.length) { empty.style.display = 'block'; body.innerHTML = ''; return; }
  empty.style.display = 'none';
  body.innerHTML = logRows.map(r => {
    const cls = statusClass(r.alert_status);
    return '<tr>' +
      '<td>' + timeLabel(parseTime(r)) + '</td>' +
      '<td>' + fmt(r.neutral_earth_voltage, 2) + '</td>' +
      '<td>' + fmt(r.leakage_current_amps, 3) + '</td>' +
      '<td>' + fmt(r.soil_moisture_percent, 0) + '</td>' +
      '<td><span class="pill ' + cls + '">' + (r.alert_status || '—') + '</span></td>' +
      '</tr>';
  }).join('');
}

// ---------------------------------------------------------------
// Charts
// ---------------------------------------------------------------
Chart.defaults.color = '#8ea69a';
Chart.defaults.font.family = "'Space Mono', monospace";
Chart.defaults.font.size = 10;

function baseOptions(yLabel) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1c2e25', borderColor: 'rgba(142,166,154,0.25)', borderWidth: 1 } },
    scales: {
      x: { grid: { color: 'rgba(142,166,154,0.08)' }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 6 } },
      y: { grid: { color: 'rgba(142,166,154,0.08)' }, title: { display: !!yLabel, text: yLabel, color: '#5c7268' } }
    }
  };
}

const voltageChart = new Chart(document.getElementById('chartVoltage'), {
  type: 'line',
  data: { labels: [], datasets: [{ data: [], borderColor: '#c17a4f', backgroundColor: 'rgba(193,122,79,0.15)', fill: true, tension: 0.3, pointRadius: 2 }] },
  options: baseOptions('V')
});
const leakageChart = new Chart(document.getElementById('chartLeakage'), {
  type: 'line',
  data: {
    labels: [], datasets: [
      { label: 'avg', data: [], borderColor: '#4fc984', backgroundColor: 'rgba(79,201,132,0.12)', fill: true, tension: 0.3, pointRadius: 2 },
      { label: 'peak', data: [], borderColor: '#e0473c', borderDash: [4, 3], fill: false, tension: 0.3, pointRadius: 1.5 }
    ]
  },
  options: baseOptions('A')
});
const moistureChart = new Chart(document.getElementById('chartMoisture'), {
  type: 'line',
  data: { labels: [], datasets: [{ data: [], borderColor: '#e2a06a', backgroundColor: 'rgba(226,160,106,0.15)', fill: true, tension: 0.3, pointRadius: 2 }] },
  options: baseOptions('%')
});

const MAX_MINUTE_BUCKETS = 120; // cap chart width to the most recent 2 hours of minute buckets

function aggregateByMinute(records) {
  const buckets = new Map(); // key: minute-start timestamp, values accumulate
  records.forEach(r => {
    const t = parseTime(r);
    const bucketDate = new Date(t.getFullYear(), t.getMonth(), t.getDate(), t.getHours(), t.getMinutes());
    const key = bucketDate.getTime();
    if (!buckets.has(key)) buckets.set(key, { t: bucketDate, v: [], i: [], m: [] });
    const b = buckets.get(key);
    const v = Number(r.neutral_earth_voltage);
    const i = Number(r.leakage_current_amps);
    const m = Number(r.soil_moisture_percent);
    if (!Number.isNaN(v)) b.v.push(v);
    if (!Number.isNaN(i)) b.i.push(i);
    if (!Number.isNaN(m)) b.m.push(m);
  });
  const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
  const max = arr => arr.length ? Math.max(...arr) : null;
  return Array.from(buckets.values())
    .sort((a, b) => a.t - b.t)
    .slice(-MAX_MINUTE_BUCKETS)
    .map(b => ({
      label: b.t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      voltageAvg: avg(b.v),
      leakageAvg: avg(b.i),
      leakagePeak: max(b.i),
      moistureAvg: avg(b.m)
    }));
}

function updateCharts(minutely) {
  const labels = minutely.map(h => h.label);
  voltageChart.data.labels = labels;
  voltageChart.data.datasets[0].data = minutely.map(h => h.voltageAvg);
  voltageChart.update();

  leakageChart.data.labels = labels;
  leakageChart.data.datasets[0].data = minutely.map(h => h.leakageAvg);
  leakageChart.data.datasets[1].data = minutely.map(h => h.leakagePeak);
  leakageChart.update();

  moistureChart.data.labels = labels;
  moistureChart.data.datasets[0].data = minutely.map(h => h.moistureAvg);
  moistureChart.update();

  const rangeEl = document.getElementById('trendRange');
  rangeEl.textContent = minutely.length
    ? minutely.length + ' minute buckets · ' + minutely[0].label + ' → ' + minutely[minutely.length - 1].label
    : 'no data yet';
}

// ---------------------------------------------------------------
// Fetch: history
// ---------------------------------------------------------------
async function fetchHistory() {
  const result = await diagnosticFetch(API_BASE + HISTORY_PATH);
  if (!result.ok) {
    console.warn('history fetch failed:', result.message);
    document.getElementById('trendRange').textContent =
      '⚠ /history unreachable — ' + result.message + ' (click "Test connection" above for details)';
    return;
  }
  const records = extractRecords(result.data);
  if (records.length) {
    updateCharts(aggregateByMinute(records));
    if (!logRows.length) {
      logRows = records
        .slice()
        .sort((a, b) => parseTime(b) - parseTime(a))
        .slice(0, MAX_LOG_ROWS);
      renderLog();
    }
  } else {
    document.getElementById('trendRange').textContent = 'connected, but response had no recognizable records — check extractRecords() for your JSON shape';
  }
}

async function testConnection() {
  const diag = document.getElementById('diagBanner');
  diag.classList.add('show');
  diag.innerHTML = 'Testing…';
  const latest = await diagnosticFetch(API_BASE + LATEST_PATH);
  const history = await diagnosticFetch(API_BASE + HISTORY_PATH);
  let html = '<b>Connection test</b><br><br>';
  html += '<b>/latest</b> → ' + (latest.ok ? '<span style="color:var(--safety-green)">OK (HTTP ' + latest.status + ')</span>' : '<span style="color:var(--fault-red)">FAILED — ' + latest.message + '</span>');
  if (!latest.ok && latest.hint) html += '<br><span style="color:var(--text-dim)">' + latest.hint + '</span>';
  if (!latest.ok && latest.raw) html += '<pre style="white-space:pre-wrap;background:rgba(0,0,0,0.25);padding:10px;border-radius:6px;margin:6px 0;font-size:11px;overflow:auto;">' + latest.raw.replace(/</g, '&lt;') + '</pre>';
  if (latest.ok) html += '<pre style="white-space:pre-wrap;background:rgba(0,0,0,0.25);padding:10px;border-radius:6px;margin:6px 0;font-size:11px;overflow:auto;">' + JSON.stringify(latest.data, null, 2).slice(0, 500).replace(/</g, '&lt;') + '</pre>';

  html += '<br><b>/history</b> → ' + (history.ok ? '<span style="color:var(--safety-green)">OK (HTTP ' + history.status + ')</span>' : '<span style="color:var(--fault-red)">FAILED — ' + history.message + '</span>');
  if (!history.ok && history.hint) html += '<br><span style="color:var(--text-dim)">' + history.hint + '</span>';
  if (!history.ok && history.raw) html += '<pre style="white-space:pre-wrap;background:rgba(0,0,0,0.25);padding:10px;border-radius:6px;margin:6px 0;font-size:11px;overflow:auto;">' + history.raw.replace(/</g, '&lt;') + '</pre>';
  if (history.ok) {
    const recs = extractRecords(history.data);
    html += '<br><span style="color:var(--text-dim)">Parsed ' + recs.length + ' record(s) from the response.</span>';
    html += '<pre style="white-space:pre-wrap;background:rgba(0,0,0,0.25);padding:10px;border-radius:6px;margin:6px 0;font-size:11px;overflow:auto;">' + JSON.stringify(history.data, null, 2).slice(0, 500).replace(/</g, '&lt;') + '</pre>';
  }

  diag.innerHTML = html;
}

// ---------------------------------------------------------------
// Boot
// ---------------------------------------------------------------
let latestTimer, historyTimer;
function startPolling() {
  clearInterval(latestTimer); clearInterval(historyTimer);
  fetchLatest(); fetchHistory();
  latestTimer = setInterval(fetchLatest, POLL_LATEST_MS);
  historyTimer = setInterval(fetchHistory, POLL_HISTORY_MS);
}

document.getElementById('applyBase').addEventListener('click', () => {
  const v = document.getElementById('apiBaseInput').value.trim().replace(/\/$/, '');
  if (!v) return;
  API_BASE = v;
  logRows = [];
  renderLog();
  document.getElementById('diagBanner').classList.remove('show');
  startPolling();
});

document.getElementById('testConn').addEventListener('click', testConnection);
document.getElementById('gaugeScale').textContent = 'scale 0 – ' + LIMITS.gaugeMax.toFixed(2) + ' A';
startPolling();