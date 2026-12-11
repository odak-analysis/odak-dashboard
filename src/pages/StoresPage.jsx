import { Link, Navigate, useSearchParams } from 'react-router'
import { paths } from '../api.js'
import { useServerData } from '../auth-context.js'

export default function StoresPage() {
  const [searchParams] = useSearchParams()
  const { data, error, loading } = useServerData(paths.stores)

  if (loading) return <p className="status">Loading stores…</p>
  if (error) return <p className="error" role="alert">{error.message}</p>

  const { stores } = data
  // Keep ?date=… when the only store opens directly.
  const search = searchParams.toString() ? `?${searchParams}` : ''
  if (stores.length === 1) {
    return <Navigate to={`/stores/${encodeURIComponent(stores[0].code)}${search}`} replace />
  }

  return (
    <section>
      <h1>Your stores</h1>
      {stores.length === 0 ? (
        <p className="empty">No store is linked to your account yet. Ask an administrator to link one.</p>
      ) : (
        <ul className="store-list">
          {stores.map((store) => (
            <li key={store.code}>
              <Link to={`/stores/${encodeURIComponent(store.code)}${search}`}>
                <span className="store-name">{store.name}</span>
                <span className="store-code">{store.code}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
