import axios from 'axios'
import { storage } from '../utils'
import en from '../i18n/translations/en'
import si from '../i18n/translations/si'
import ta from '../i18n/translations/ta'

/**
 * Single Axios instance. Session cookie + XSRF-TOKEN cookie (sent back as X-XSRF-TOKEN).
 * Errors are normalised to { status, code, message, fieldErrors, details }.
 *
 * Cold starts (the API host sleeps after a quiet period and needs a few minutes to start again):
 *  - One shared "wake-up" check (GET /auth/csrf: public, no database) runs at a time; every caller waits on it.
 *  - GET requests that fail because the server is asleep are resent after it answers – at most 2 resends.
 *  - POST/PUT/PATCH/DELETE wait for the server BEFORE they are sent, then go out exactly once.
 *    They are never resent automatically (the only exception is the existing CSRF_INVALID retry, which is
 *    safe because the server rejected the request without processing it).
 *  - Progress is broadcast as SERVER_STATUS_EVENT for the "Server is waking up" banner.
 */
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'
const REQUEST_TIMEOUT_MS = 20000

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  timeout: REQUEST_TIMEOUT_MS,
})

/** Fired on window when an API call answers 401 (the server no longer has a logged-in session). */
export const SESSION_ENDED_EVENT = 'anf:session-ended'

/** Fired on window when the server status changes; detail = { status }. */
export const SERVER_STATUS_EVENT = 'anf:server-status'

// ------------------------------------------------------------------ cold-start handling
const WAKE_BUDGET_MS = 240_000          // give up waiting after 4 minutes (a cold start takes about 2.5)
const PROBE_TIMEOUT_MS = 20_000         // one wake-up check may be held this long by the host
const PROBE_BACKOFF_MS = [2000, 3000, 5000, 8000, 10000]  // pause between checks; then every 10 s
const FRESH_MS = 5 * 60_000             // a success within this window means the server is awake
const SLOW_HINT_MS = 6000               // a request still pending after this, with no recent success → "waking"
const MAX_GET_RESENDS = 2
const SAFE_METHODS = new Set(['get', 'head', 'options'])
const GATEWAY_STATUSES = new Set([502, 503, 504])

// separate instance without interceptors, so the wake-up check never recurses into itself
const probe = axios.create({ baseURL: BASE_URL, withCredentials: true, timeout: PROBE_TIMEOUT_MS })

/** status: 'unknown' | 'up' | 'waking' | 'down' (gave up after WAKE_BUDGET_MS) | 'offline' */
const server = { status: 'unknown', lastOkAt: 0 }
let wakePromise = null

export const getServerStatus = () => server.status

function setStatus(status) {
  if (server.status === status) return
  server.status = status
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SERVER_STATUS_EVENT, { detail: { status } }))
}

function markUp() {
  server.lastOkAt = Date.now()
  setStatus('up')
}

const isFresh = () => server.status === 'up' && Date.now() - server.lastOkAt < FRESH_MS
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false
const methodOf = (cfg) => (cfg?.method || 'get').toLowerCase()
const isHtml = (res) => /text\/html/i.test(String(res?.headers?.['content-type'] || ''))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Errors raised by this module before a request is sent (it never reached the server). */
function unavailable(code) {
  return Object.assign(new Error(code), { anfCode: code })
}

/**
 * True when the failure means "the server is asleep or unreachable", not "the server answered with an error".
 * Cancelled requests are never transient.
 */
function isTransient(error) {
  if (!error || axios.isCancel(error) || error.anfCode) return false
  const res = error.response
  if (!res) return error.isAxiosError === true   // timeout, dropped connection, no network
  if (GATEWAY_STATUSES.has(res.status)) return true   // host proxy answered: the API is not up yet
  // an HTML page instead of our JSON is the host's placeholder – except a 4xx, which the server itself sent
  return isHtml(res) && (res.status < 400 || res.status >= 500)
}

/** Waits for a shared promise, but lets one caller stop waiting via its AbortSignal. */
function abortable(promise, signal) {
  if (!signal) return promise
  if (signal.aborted) return Promise.reject(new axios.CanceledError())
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new axios.CanceledError())
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort))
  })
}

async function probeLoop() {
  const startedAt = Date.now()
  // the first check can be held by the host for a long time – show the banner while we wait
  // (unless another request got a real answer in the meantime)
  const slow = setTimeout(() => { if (!isFresh()) setStatus('waking') }, SLOW_HINT_MS)
  try {
    for (let attempt = 0; ; attempt++) {
      if (attempt > 0 && isFresh()) return   // another request already reached the API: stop checking
      if (isOffline()) { setStatus('offline'); throw unavailable('OFFLINE') }
      try {
        const res = await probe.get('/auth/csrf')
        if (!isHtml(res)) { markUp(); return }
      } catch (error) {
        if (!isTransient(error)) { markUp(); return }   // e.g. a 4xx: the application itself answered
      }
      if (isFresh()) return                          // answered elsewhere while this check was held
      setStatus('waking')
      const remaining = WAKE_BUDGET_MS - (Date.now() - startedAt)
      if (remaining <= 0) { setStatus('down'); throw unavailable('SERVER_WAKING') }
      await sleep(Math.min(PROBE_BACKOFF_MS[Math.min(attempt, PROBE_BACKOFF_MS.length - 1)], remaining))
    }
  } finally {
    clearTimeout(slow)
  }
}

/**
 * Resolves once the server answers (immediately if it answered recently). Rejects with code
 * SERVER_WAKING after WAKE_BUDGET_MS, OFFLINE when the device has no network, or a cancel error
 * when `signal` aborts. Only one wake-up check runs at a time, however many callers wait.
 */
export function waitForServer(signal) {
  if (isFresh()) return Promise.resolve()
  if (!wakePromise) {
    if (isOffline()) { setStatus('offline'); return Promise.reject(unavailable('OFFLINE')) }
    const p = probeLoop()
    const clear = () => { if (wakePromise === p) wakePromise = null }
    p.then(clear, clear)
    wakePromise = p
  }
  return abortable(wakePromise, signal)
}

/** Starts (or joins) the wake-up check in the background – used by the banner and on tab/network return. */
export function retryServerConnection() {
  // after giving up (or coming back online) show "waking" right away while we check again
  if ((server.status === 'down' || server.status === 'offline') && !isOffline()) setStatus('waking')
  waitForServer().catch(() => {})
}

if (typeof window !== 'undefined') {
  // back online: check again so the banner clears by itself
  window.addEventListener('online', () => { if (server.status !== 'up') retryServerConnection() })
  window.addEventListener('offline', () => setStatus('offline'))
  // phone/tab returns after a while: start waking the server while the visitor reads the page they already have
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !isFresh()) retryServerConnection()
    })
  }
}

function startSlowHint(config) {
  clearTimeout(config._anfSlowTimer)
  config._anfSlowTimer = setTimeout(() => {
    if (isFresh()) return               // the server is awake; this request is just slow
    setStatus('waking')
    retryServerConnection()             // the shared check settles the banner even if this request is cancelled
  }, SLOW_HINT_MS)
}
const stopSlowHint = (config) => { if (config) clearTimeout(config._anfSlowTimer) }

// ------------------------------------------------------------------ CSRF
let csrfReady = null
export function ensureCsrf() {
  if (document.cookie.includes('XSRF-TOKEN=')) return Promise.resolve()
  if (!csrfReady) csrfReady = api.get('/auth/csrf').catch(() => {}).finally(() => { csrfReady = null })
  return csrfReady
}

// ------------------------------------------------------------------ interceptors
api.interceptors.request.use(async (config) => {
  const m = methodOf(config)
  if (!SAFE_METHODS.has(m)) {
    // never send a write into a sleeping server: wait until it answers, then send it once
    await waitForServer(config.signal)
    if (!config.url?.endsWith('/auth/csrf')) await ensureCsrf()
  } else if (wakePromise) {
    // a wake-up check is already running: wait for it instead of opening another held connection
    await waitForServer(config.signal)
  }
  startSlowHint(config)
  return config
})

async function onResponseError(error) {
  stopSlowHint(error?.config)
  // raised before sending (server never answered / offline / cancelled while waiting): nothing was sent
  if (error?.anfCode || axios.isCancel(error)) return Promise.reject(normalise(error))

  const res = error.response
  const cfg = error.config
  if (res && !isTransient(error)) markUp()   // any real answer from the API means it is awake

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

  if (cfg && isTransient(error)) {
    if (server.status === 'up') setStatus('unknown')   // re-check before trusting it again
    if (SAFE_METHODS.has(methodOf(cfg))) {
      const resends = cfg._anfResends || 0
      if (resends < MAX_GET_RESENDS) {
        cfg._anfResends = resends + 1
        try {
          await waitForServer(cfg.signal)
        } catch (waitError) {
          return Promise.reject(normalise(waitError))
        }
        return api(cfg)
      }
    } else {
      // A write was sent but no real answer came back: it may or may not have been saved. Never resend it.
      return Promise.reject(normalise(error, { unconfirmed: true }))
    }
  }
  return Promise.reject(normalise(error))
}

api.interceptors.response.use(
  (res) => {
    stopSlowHint(res.config)
    // an HTML page from an /api URL is the host's placeholder, not our API
    if (isHtml(res)) {
      return onResponseError(new axios.AxiosError('Unexpected HTML response', axios.AxiosError.ERR_BAD_RESPONSE,
        res.config, res.request, res))
    }
    markUp()
    return res
  },
  onResponseError,
)

// ------------------------------------------------------------------ errors
const DICTIONARIES = { en, si, ta }

/** Translated text for errors made here (outside React), in the language the visitor chose. */
function serverText(key) {
  const lang = storage.get('anf.lang', 'en')
  return DICTIONARIES[lang]?.ui?.server?.[key] || en.ui.server[key]
}

const clientError = (code, key) => ({ status: 0, code, message: serverText(key), fieldErrors: [] })

export function normalise(error, { unconfirmed = false } = {}) {
  if (error?.anfCode === 'SERVER_WAKING') return clientError('SERVER_WAKING', 'errWaking')
  if (error?.anfCode === 'OFFLINE') return clientError('OFFLINE', 'errOffline')
  if (axios.isCancel(error)) return { status: 0, code: 'CANCELED', message: 'Request cancelled.', fieldErrors: [] }
  if (unconfirmed) return isOffline() ? clientError('OFFLINE', 'errOffline') : clientError('REQUEST_UNCONFIRMED', 'errUnconfirmed')
  const res = error?.response
  if (!res || (isHtml(res) && res.status < 400)) {   // no answer, or the host's placeholder page
    return isOffline() ? clientError('OFFLINE', 'errOffline') : clientError('NETWORK', 'errNetwork')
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
