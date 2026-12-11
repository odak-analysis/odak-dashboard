import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from './App.jsx'
import { fakeServer, OVERVIEW, requests, SIGNED_IN, SIGNED_OUT, STORES } from './test/server.js'

// ECharts needs a real layout engine; the chart's option is tested on its own.
vi.mock('./components/EntriesChart.jsx', () => ({
  default: ({ entriesByHour }) => (
    <ol data-testid="entries-chart">
      {entriesByHour.map(({ hour, entry_count: count }) => (
        <li key={hour}>{`${hour}:${count}`}</li>
      ))}
    </ol>
  ),
}))

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

async function signIn(user, password = 'right') {
  await user.type(await screen.findByLabelText('Username'), 'zeynep')
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('sign-in', () => {
  it('shows a clear error for a wrong username or password', async () => {
    const user = userEvent.setup()
    fakeServer({
      'GET /api/auth/session': SIGNED_OUT,
      'POST /api/auth/login': [401, { detail: 'Invalid username or password.' }],
    })
    renderAt('/')

    await signIn(user, 'wrong')

    expect(await screen.findByRole('alert')).toHaveTextContent('The username or password is wrong.')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('sends the credentials with the CSRF token and opens the only store', async () => {
    const user = userEvent.setup()
    document.cookie = 'csrftoken=token-123'
    let signedIn = false
    const fetchMock = fakeServer({
      'GET /api/auth/session': SIGNED_OUT,
      'POST /api/auth/login': ({ init, body }) => {
        expect(init.headers['X-CSRFToken']).toBe('token-123')
        expect(body).toEqual({ username: 'zeynep', password: 'right' })
        signedIn = true
        return SIGNED_IN
      },
      'GET /api/stores': () => (signedIn ? [200, { stores: STORES }] : SIGNED_OUT),
      'GET /api/stores/store-01/overview': [200, OVERVIEW],
    })
    renderAt('/')

    await signIn(user)

    expect(await screen.findByRole('heading', { name: 'Bornova' })).toBeInTheDocument()
    expect(requests(fetchMock)).toContain('GET /api/stores/store-01/overview')
  })

  it('lists the stores when the account has more than one', async () => {
    fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores': [
        200,
        { stores: [...STORES, { code: 'store-02', name: 'Karşıyaka', time_zone: 'Europe/Istanbul' }] },
      ],
    })
    renderAt('/')

    expect(await screen.findByRole('link', { name: /Bornova/ })).toHaveAttribute('href', '/stores/store-01')
    expect(screen.getByRole('link', { name: /Karşıyaka/ })).toHaveAttribute('href', '/stores/store-02')
  })

  it('loads no store data before sign-in', async () => {
    const fetchMock = fakeServer({ 'GET /api/auth/session': SIGNED_OUT })
    renderAt('/stores/store-01?date=2026-12-05')

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(requests(fetchMock)).toEqual(['GET /api/auth/session'])
  })

  it('returns to the requested overview after sign-in', async () => {
    const user = userEvent.setup()
    let signedIn = false
    const fetchMock = fakeServer({
      'GET /api/auth/session': SIGNED_OUT,
      'POST /api/auth/login': () => {
        signedIn = true
        return SIGNED_IN
      },
      'GET /api/stores/store-01/overview': () => (signedIn ? [200, OVERVIEW] : SIGNED_OUT),
    })
    renderAt('/stores/store-01?date=2026-12-05')

    await signIn(user)

    expect(await screen.findByRole('heading', { name: 'Bornova' })).toBeInTheDocument()
    expect(requests(fetchMock)).toContain('GET /api/stores/store-01/overview?date=2026-12-05')
  })
})

describe('sign-out and 401', () => {
  it('returns to sign-in when the server answers 401', async () => {
    fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores/store-01/overview': SIGNED_OUT,
    })
    renderAt('/stores/store-01')

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByText('Bornova')).not.toBeInTheDocument()
  })

  it('signs out and shows the sign-in screen', async () => {
    const user = userEvent.setup()
    document.cookie = 'csrftoken=token-123'
    const fetchMock = fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores/store-01/overview': [200, OVERVIEW],
      'POST /api/auth/logout': ({ init }) => {
        expect(init.headers['X-CSRFToken']).toBe('token-123')
        return [204]
      },
    })
    renderAt('/stores/store-01')

    await user.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByText('Bornova')).not.toBeInTheDocument()
    expect(requests(fetchMock)).toContain('POST /api/auth/logout')
  })
})

describe('store overview', () => {
  it('shows the values the server returns', async () => {
    const fetchMock = fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores/store-01/overview': [200, OVERVIEW],
    })
    renderAt('/stores/store-01')

    expect(await screen.findByRole('heading', { name: 'Bornova' })).toBeInTheDocument()
    // Without a date in the address, the server picks today in the store's time zone.
    expect(requests(fetchMock)).toContain('GET /api/stores/store-01/overview')
    expect(screen.getByText('Saturday, 5 December 2026')).toBeInTheDocument()
    expect(screen.getByTestId('total-entries')).toHaveTextContent('22')

    const bars = within(screen.getByTestId('entries-chart')).getAllByRole('listitem')
    expect(bars).toHaveLength(24)
    expect(bars[10]).toHaveTextContent('10:15')
    expect(bars[0]).toHaveTextContent('0:null')
    expect(screen.getByText(/Grey hours were not measured/)).toBeInTheDocument()

    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows[1]).toHaveTextContent(/Dairy\s*6\s*32\.6 s/)
    expect(rows[2]).toHaveTextContent(/Bakery\s*0\s*–/)
  })

  it('asks for the date given in the address', async () => {
    const fetchMock = fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores/store-01/overview': ({ search }) => [
        200,
        { ...OVERVIEW, date: new URLSearchParams(search).get('date') },
      ],
    })
    renderAt('/stores/store-01?date=2026-12-03')

    expect(await screen.findByText('Thursday, 3 December 2026')).toBeInTheDocument()
    expect(requests(fetchMock)).toContain('GET /api/stores/store-01/overview?date=2026-12-03')
  })

  it('links back to the store list when the account has more than one store', async () => {
    const user = userEvent.setup()
    fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores': [
        200,
        { stores: [...STORES, { code: 'store-02', name: 'Karşıyaka', time_zone: 'Europe/Istanbul' }] },
      ],
      'GET /api/stores/store-01/overview': [200, OVERVIEW],
    })
    renderAt('/stores/store-01?date=2026-12-05')

    const link = await screen.findByRole('link', { name: /See all stores/ })
    expect(link).toHaveAttribute('href', '/?date=2026-12-05')
    await user.click(link)

    expect(await screen.findByRole('heading', { name: 'Your stores' })).toBeInTheDocument()
    expect(screen.getByText('Karşıyaka')).toBeInTheDocument()
  })

  it('shows no link to the store list when the account has only one store', async () => {
    fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores': [200, { stores: STORES }],
      'GET /api/stores/store-01/overview': [200, OVERVIEW],
    })
    renderAt('/stores/store-01')

    expect(await screen.findByRole('heading', { name: 'Bornova' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /See all stores/ })).not.toBeInTheDocument()
  })

  it('keeps the date in the address when the only store opens', async () => {
    const fetchMock = fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores': [200, { stores: STORES }],
      'GET /api/stores/store-01/overview': [200, OVERVIEW],
    })
    renderAt('/?date=2026-12-05')

    expect(await screen.findByRole('heading', { name: 'Bornova' })).toBeInTheDocument()
    expect(requests(fetchMock)).toContain('GET /api/stores/store-01/overview?date=2026-12-05')
  })

  it('shows an empty state when there is no data for the date', async () => {
    fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores/store-01/overview': [
        200,
        {
          ...OVERVIEW,
          total_entries: 0,
          entries_by_hour: OVERVIEW.entries_by_hour.map(({ hour }) => ({ hour, entry_count: null })),
          aisles: OVERVIEW.aisles.map((aisle) => ({ ...aisle, visits: 0, average_dwell_seconds: null })),
        },
      ],
    })
    renderAt('/stores/store-01')

    expect(await screen.findByRole('status')).toHaveTextContent('No data for Saturday, 5 December 2026.')
    expect(screen.queryByTestId('entries-chart')).not.toBeInTheDocument()
    expect(screen.queryByTestId('total-entries')).not.toBeInTheDocument()
  })

  it('shows the server reason for a wrong date in the address', async () => {
    fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores/store-01/overview': [400, { detail: 'Give the date as YYYY-MM-DD.' }],
    })
    renderAt('/stores/store-01?date=05-12-2026')

    expect(await screen.findByRole('alert')).toHaveTextContent('Give the date as YYYY-MM-DD.')
  })

  it('does not reveal whether an unlinked store exists', async () => {
    fakeServer({
      'GET /api/auth/session': SIGNED_IN,
      'GET /api/stores/store-09/overview': [403, { detail: 'You do not have access to this store.' }],
    })
    renderAt('/stores/store-09')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This store does not exist or is not linked to your account.',
    )
  })
})
