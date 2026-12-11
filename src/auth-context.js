import { createContext, useContext, useEffect, useState } from 'react'
import { request, SignedOutError } from './api.js'

export const AuthContext = createContext(null)

/** `{ user, signIn, signOut, signedOut }` from AuthProvider. */
export function useAuth() {
  return useContext(AuthContext)
}

/**
 * GET `path` for a signed-in screen. A 401 signs the user out, which sends
 * them back to the sign-in screen; other errors are returned as `error`.
 */
export function useServerData(path) {
  const { signedOut } = useAuth()
  const [result, setResult] = useState({ path: null, data: null, error: null })

  useEffect(() => {
    let active = true
    request(path)
      .then((data) => active && setResult({ path, data, error: null }))
      .catch((error) => {
        if (!active) return
        if (error instanceof SignedOutError) signedOut()
        else setResult({ path, data: null, error })
      })
    return () => {
      active = false
    }
  }, [path, signedOut])

  // Until the answer for this path arrives, show nothing from an earlier path.
  if (result.path !== path) return { data: null, error: null, loading: true }
  return { ...result, loading: false }
}
