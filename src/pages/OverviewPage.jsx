import { lazy, Suspense } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { paths } from '../api.js'
import { useServerData } from '../auth-context.js'
import { formatDate, formatNumber, formatSeconds } from '../format.js'

// ECharts is loaded only when a chart is shown, not on the sign-in screen.
const EntriesChart = lazy(() => import('../components/EntriesChart.jsx'))

const NO_ACCESS = 'This store does not exist or is not linked to your account.'

export default function OverviewPage() {
  const { storeCode } = useParams()
  const [searchParams] = useSearchParams()
  // Without ?date=, the server uses today in the store's time zone.
  const date = searchParams.get('date') || undefined
  const { data, error, loading } = useServerData(paths.overview(storeCode, date))
  // The way back to the store list is shown only when there is a list to go back to.
  const { data: storeList } = useServerData(paths.stores)
  const hasOtherStores = (storeList?.stores.length ?? 0) > 1

  if (loading) return <p className="status">Loading the store overview…</p>
  if (error) {
    return (
      <section>
        <p className="error" role="alert">
          {error.status === 403 ? NO_ACCESS : error.message}
        </p>
        <Link to="/">Back to your stores</Link>
      </section>
    )
  }

  const measured = data.entries_by_hour.some(({ entry_count: count }) => count !== null)
  const visited = data.aisles.some(({ visits }) => visits > 0)

  return (
    <section className="overview">
      {hasOtherStores && (
        <Link to={date ? `/?${new URLSearchParams({ date })}` : '/'} className="all-stores">
          ← See all stores
        </Link>
      )}
      <header className="overview-header">
        <div>
          <h1>{data.store.name}</h1>
          <p className="muted">
            {data.store.code} · {data.store.time_zone}
          </p>
        </div>
        <p className="overview-date">
          <time dateTime={data.date}>{formatDate(data.date)}</time>
        </p>
      </header>

      {!measured && !visited ? (
        <p className="empty" role="status">
          No data for {formatDate(data.date)}. The edge computer has not sent any counts for this date.
        </p>
      ) : (
        <>
          <div className="cards">
            <div className="card stat">
              <span className="stat-label">Total entries</span>
              <span className="stat-value" data-testid="total-entries">
                {formatNumber(data.total_entries)}
              </span>
            </div>
          </div>

          <div className="card">
            <h2>Entries per hour</h2>
            {measured ? (
              <>
                <Suspense fallback={<div className="chart" />}>
                  <EntriesChart entriesByHour={data.entries_by_hour} />
                </Suspense>
                {data.entries_by_hour.some(({ entry_count: count }) => count === null) && (
                  <p className="chart-note">
                    <span className="swatch" aria-hidden="true" /> Grey hours were not measured.
                    A measured hour without entries shows 0.
                  </p>
                )}
              </>
            ) : (
              <p className="empty">No entry counts for this date.</p>
            )}
          </div>

          <div className="card">
            <h2>Aisles</h2>
            <table className="aisles">
              <thead>
                <tr>
                  <th scope="col">Aisle</th>
                  <th scope="col" className="number">Visits</th>
                  <th scope="col" className="number">Average dwell time</th>
                </tr>
              </thead>
              <tbody>
                {data.aisles.length === 0 && (
                  <tr>
                    <td colSpan={3} className="muted">This store has no aisles yet.</td>
                  </tr>
                )}
                {data.aisles.map((aisle) => (
                  <tr key={aisle.code}>
                    <th scope="row">{aisle.name}</th>
                    <td className="number">{formatNumber(aisle.visits)}</td>
                    <td className="number">
                      {aisle.average_dwell_seconds === null ? '–' : formatSeconds(aisle.average_dwell_seconds)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
