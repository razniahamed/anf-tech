import axios from 'axios'

/**
 * Single Axios instance. Session cookie + XSRF-TOKEN cookie (sent back as X-XSRF-TOKEN).
 * Errors are normalised to { status, code, message, fieldErrors, details }.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  timeout: 20000,
})

/** Fired on window when an API call answers 401 (the server no longer has a logged-in session). */
export const SESSION_ENDED_EVENT = 'anf:session-ended'

let csrfReady = null
export function ensureCsrf() {
  if (document.cookie.includes('XSRF-TOKEN=')) return Promise.resolve()
  if (!csrfReady) csrfReady = api.get('/auth/csrf').catch(() => {}).finally(() => { csrfReady = null })
  return csrfReady
}

api.interceptors.request.use(async (config) => {
  const m = (config.method || 'get').toLowerCase()
  if (!['get', 'head', 'options'].includes(m) && !config.url?.endsWith('/auth/csrf')) await ensureCsrf()
  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const res = error.response
    const cfg = error.config
    // CSRF token rotated (e.g. after login/logout): fetch a fresh one and retry once
    if (res?.status === 403 && res.data?.code === 'CSRF_INVALID' && cfg && !cfg._csrfRetry) {
      cfg._csrfRetry = true
      await api.get('/auth/csrf').catch(() => {})
      return api(cfg)
    }
    // Session ended (timeout, logout elsewhere, deactivated): let the app drop back to guest mode.
    // Login attempts are excluded – a wrong password must not look like an expired session.
    if (res?.status === 401 && !/\/auth\/login$/.test(cfg?.url || '')) {
      window.dispatchEvent(new CustomEvent(SESSION_ENDED_EVENT))
    }
    return Promise.reject(normalise(error))
  },
)

export function normalise(error) {
  const res = error?.response
  if (!res) {
    return { status: 0, code: 'NETWORK', message: 'Cannot reach the server. Check your connection and try again.', fieldErrors: [] }
  }
  const d = res.data && typeof res.data === 'object' ? res.data : {}
  return {
    status: res.status,
    code: d.code || 'ERROR',
    message: d.message || 'Something went wrong. Please try again.',
    fieldErrors: d.fieldErrors || [],
    details: d.details,
  }
}

/** fieldErrors array → { field: message } (drops the "customer." prefix). */
export function fieldMap(err) {
  const out = {}
  for (const f of err?.fieldErrors || []) out[f.field.replace(/^customer\./, '')] = f.message
  return out
}

export const data = (p) => p.then((r) => r.data)
export default api
