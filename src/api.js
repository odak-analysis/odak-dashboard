// Calls to the central server. See the API section of the odak-server README.

/** The server answered 401: the session is missing or has ended. */
export class SignedOutError extends Error {
  constructor() {
    super('You are not signed in.')
    this.name = 'SignedOutError'
  }
}

/** The server answered with an error; `detail` is its reason. */
export class ApiError extends Error {
  constructor(status, detail) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
  }
}

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function csrfToken() {
  const cookie = document.cookie
    .split('; ')
    .find((part) => part.startsWith('csrftoken='))
  return cookie ? decodeURIComponent(cookie.slice('csrftoken='.length)) : ''
}

/**
 * Send a request and return the JSON body (or null for an empty body).
 * Throws SignedOutError for 401 and ApiError for any other error status.
 */
export async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (UNSAFE_METHODS.has(method)) headers['X-CSRFToken'] = csrfToken()

  let response
  try {
    response = await fetch(path, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'The server cannot be reached. Try again later.')
  }

  if (response.status === 401) throw new SignedOutError()
  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }
  if (!response.ok) {
    const detail = data?.detail ?? `The server answered with status ${response.status}.`
    throw new ApiError(response.status, detail)
  }
  return data
}

export const api = {
  session: () => request('/api/auth/session'),
  login: (username, password) =>
    request('/api/auth/login', { method: 'POST', body: { username, password } }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
}

/** Paths of the store data endpoints, for useServerData. */
export const paths = {
  stores: '/api/stores',
  overview: (storeCode, date) => {
    const query = date ? `?${new URLSearchParams({ date })}` : ''
    return `/api/stores/${encodeURIComponent(storeCode)}/overview${query}`
  },
}
