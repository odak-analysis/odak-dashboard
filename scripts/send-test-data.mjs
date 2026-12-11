// Send test aggregates to the local central server, as the edge would.
//
// It sends one payload with two days for one store: today in the store's
// time zone and 2026-12-05, so the overview can be checked for today and for
// a date given in the address. Sending it again changes nothing, because the
// server replaces a record with the same key.
//
// Usage (see the README):
//   ODAK_EDGE_TOKEN=<edge token> npm run test-data
//
// Settings (environment variables):
//   ODAK_EDGE_TOKEN  Required. The store's edge token from the server admin.
//   ODAK_STORE       Store code. Default: store-01
//   ODAK_TIME_ZONE   The store's time zone. Default: Europe/Istanbul
//   ODAK_SERVER_URL  Default: http://localhost:8000

import { pathToFileURL } from 'node:url'

const token = process.env.ODAK_EDGE_TOKEN
const store = process.env.ODAK_STORE ?? 'store-01'
const timeZone = process.env.ODAK_TIME_ZONE ?? 'Europe/Istanbul'
const serverUrl = process.env.ODAK_SERVER_URL ?? 'http://localhost:8000'

export const FIXED_DATE = '2026-12-05'

/** Today as YYYY-MM-DD in the given time zone. */
export function today(zone, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(now)
}

/** Entry counts per hour and aisle visits [visits, total dwell seconds] per hour. */
const DAYS = {
  today: {
    entries: { 9: 4, 10: 15, 11: 7, 12: 21, 13: 18, 14: 0, 15: 9 },
    aisles: { 'aisle-01': { 10: [6, 195.5], 12: [3, 64] }, 'aisle-02': { 12: [5, 210] } },
  },
  fixed: {
    entries: { 9: 0, 10: 15, 11: 7 },
    aisles: { 'aisle-01': { 10: [6, 195.5] } },
  },
}

function records(date, { entries, aisles }) {
  const result = Object.entries(entries).map(([hour, count]) => ({
    date,
    hour: Number(hour),
    entry_count: count,
  }))
  for (const [aisle, hours] of Object.entries(aisles)) {
    for (const [hour, [visits, dwell]] of Object.entries(hours)) {
      result.push({ date, hour: Number(hour), aisle_id: aisle, visit_count: visits, total_dwell_seconds: dwell })
    }
  }
  return result
}

/** What the overview must show for a day of DAYS. */
function expected(date, { entries, aisles }) {
  const total = Object.values(entries).reduce((sum, count) => sum + count, 0)
  const lines = [`  ${date}: total entries ${total}`]
  for (const [aisle, hours] of Object.entries(aisles)) {
    const visits = Object.values(hours).reduce((sum, [v]) => sum + v, 0)
    const dwell = Object.values(hours).reduce((sum, [, d]) => sum + d, 0)
    lines.push(`    ${aisle}: ${visits} visits, average dwell ${(dwell / visits).toFixed(1)} s`)
  }
  return lines.join('\n')
}

async function main() {
  if (!token) {
    console.error('Set ODAK_EDGE_TOKEN to the edge token of the store (see the README).')
    process.exit(1)
  }
  const day = today(timeZone)
  if (day === FIXED_DATE) {
    console.error(`Today is ${FIXED_DATE}; the two test days would be the same.`)
    process.exit(1)
  }
  const payload = {
    version: 1,
    store_id: store,
    sent_at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    records: [...records(day, DAYS.today), ...records(FIXED_DATE, DAYS.fixed)],
  }

  let response
  try {
    response = await fetch(`${serverUrl}/api/edge/aggregates`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    console.error(`The server at ${serverUrl} cannot be reached. Is it running?`)
    process.exit(1)
  }
  const body = await response.text()
  if (!response.ok) {
    console.error(`The server answered ${response.status}: ${body}`)
    process.exit(1)
  }
  console.log(`Sent test data for ${store}: ${body}`)
  console.log('The overview should show:')
  console.log(expected(day, DAYS.today))
  console.log(expected(FIXED_DATE, DAYS.fixed))
}

// Compare as file URLs: on Windows, process.argv[1] is a path such as
// C:\odak\scripts\send-test-data.mjs, which never equals a plain "file://" + path.
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
