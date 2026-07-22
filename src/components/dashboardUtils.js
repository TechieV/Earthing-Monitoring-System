export function formatTimestamp(ms) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(ms))
}

export function formatHour(ms) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms))
}

export function getSeverityClass(severity) {
  if (severity === 'green') return 'progress-green'
  if (severity === 'orange') return 'progress-orange'
  return 'progress-red'
}

export function getAlertClass(status) {
  const normalized = status.toLowerCase()
  if (normalized === 'ok') return 'alert-ok'
  if (normalized.includes('warn')) return 'alert-warning'
  return 'alert-danger'
}

export function getAlertLabel(status) {
  if (status.toLowerCase() === 'ok') return 'Normal'
  if (status.toLowerCase().includes('warn')) return 'Warning'
  return 'Alert'
}

export function normalizeSeries(values, min, max) {
  return values.map((value) => {
    if (max === min) return 0.5
    return (value - min) / (max - min)
  })
}

export function buildLinePath(values, width, height, padding = 20) {
  const count = values.length
  const xStep = count > 1 ? (width - padding * 2) / (count - 1) : 0
  return values
    .map((value, index) => {
      const x = padding + index * xStep
      const y = height - padding - value * (height - padding * 2)
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
    })
    .join(' ')
}
