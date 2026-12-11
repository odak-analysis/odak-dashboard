import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { SignedOutError } from '../api.js'
import { useAuth } from '../auth-context.js'

export default function LoginPage() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Return to the page that needed sign-in, or to the store list.
  const target = location.state?.from ?? '/'

  if (user === undefined) return <p className="status">Loading…</p>
  if (user) return <Navigate to={target} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(username, password)
      navigate(target, { replace: true })
    } catch (err) {
      setError(
        err instanceof SignedOutError
          ? 'The username or password is wrong.'
          : err.message,
      )
      setPassword('')
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <form className="login-card" onSubmit={handleSubmit} noValidate>
        <h1>ODAK</h1>
        <p className="login-subtitle">Sign in to see your stores.</p>
        <label>
          Username
          <input
            name="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || !username || !password}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
