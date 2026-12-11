import { useState } from 'react'
import { Link, Outlet } from 'react-router'
import { useAuth } from '../auth-context.js'

export default function Layout() {
  const { user, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } catch {
      // The user is signed out on this screen either way.
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          ODAK
        </Link>
        <div className="topbar-user">
          <span>{user.username}</span>
          <button type="button" className="button-secondary" onClick={handleSignOut} disabled={signingOut}>
            Sign out
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
