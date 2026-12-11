import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { api } from './api.js'
import { AuthContext, useAuth } from './auth-context.js'

/**
 * Keeps the signed-in user. `user` is undefined while the session is being
 * checked, null when signed out, and `{ username }` when signed in.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    let active = true
    // Also sets the csrftoken cookie that sign-in needs.
    api
      .session()
      .then((data) => active && setUser(data.user))
      .catch(() => active && setUser(null))
    return () => {
      active = false
    }
  }, [])

  const signIn = useCallback(async (username, password) => {
    const data = await api.login(username, password)
    setUser(data.user)
  }, [])

  const signOut = useCallback(async () => {
    try {
      await api.logout()
    } finally {
      setUser(null)
    }
  }, [])

  // Called when any data endpoint answers 401.
  const signedOut = useCallback(() => setUser(null), [])

  const value = useMemo(
    () => ({ user, signIn, signOut, signedOut }),
    [user, signIn, signOut, signedOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/** Shows its children only to a signed-in user; others go to sign-in. */
export function RequireAuth({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (user === undefined) return <p className="status">Loading…</p>
  if (user === null) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}
