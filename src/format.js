/** "2026-12-05" → "Saturday, 5 December 2026" (the date itself, no time zone shift). */
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-GB').format(value)
}

/** Average dwell seconds as the server rounds them, e.g. "32.6 s". */
export function formatSeconds(value) {
  return `${new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)} s`
}

/** 9 → "09:00–10:00" */
export function hourRange(hour) {
  const pad = (h) => String(h).padStart(2, '0')
  return `${pad(hour)}:00–${pad((hour + 1) % 24)}:00`
}
