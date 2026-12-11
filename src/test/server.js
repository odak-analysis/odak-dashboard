import { vi } from 'vitest'

export const OVERVIEW = {
  store: { code: 'store-01', name: 'Bornova', time_zone: 'Europe/Istanbul' },
  date: '2026-12-05',
  total_entries: 22,
  entries_by_hour: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    entry_count: { 9: 0, 10: 15, 11: 7 }[hour] ?? null,
  })),
  aisles: [
    { code: 'aisle-01', name: 'Dairy', visits: 6, average_dwell_seconds: 32.6 },
    { code: 'aisle-02', name: 'Bakery', visits: 0, average_dwell_seconds: null },
  ],
}

export const STORES = [{ code: 'store-01', name: 'Bornova', time_zone: 'Europe/Istanbul' }]

function json(status, body) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
  })
}

/**
 * Replace fetch with a fake central server. `routes` maps "METHOD /path" to a
 * function (or value) giving [status, body]. Returns the fetch mock.
 */
export function fakeServer(routes) {
  const fetchMock = vi.fn(async (url, init = {}) => {
    const { pathname, search } = new URL(url, 'http://localhost')
    const key = `${init.method ?? 'GET'} ${pathname}`
    const route = routes[key]
    if (route === undefined) return json(404, { detail: `No fake route for ${key}` })
    const [status, body] =
      typeof route === 'function' ? route({ search, init, body: init.body && JSON.parse(init.body) }) : route
    return json(status, body)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** The requests sent to the fake server, as "METHOD /path?query". */
export function requests(fetchMock) {
  return fetchMock.mock.calls.map(([url, init = {}]) => `${init.method ?? 'GET'} ${url}`)
}

export const SIGNED_IN = [200, { user: { username: 'zeynep' } }]
export const SIGNED_OUT = [401, { detail: 'Sign in first.' }]
