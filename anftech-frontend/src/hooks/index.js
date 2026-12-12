import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { SERVER_STATUS_EVENT } from '../services/apiClient'

// errors meaning "the server could not be reached" – the read is repeated once the server answers again
const RELOAD_WHEN_SERVER_UP = new Set(['SERVER_WAKING', 'NETWORK', 'OFFLINE'])

/**
 * { data, loading, error, reload, setData } around a service call; re-runs when deps change.
 * Use it for reads (GET) only: after a connection error it reloads by itself when the server is back.
 */
export function useApi(fn, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ data: undefined, loading: enabled, error: null })
  const seq = useRef(0)
  const fnRef = useRef(fn)
  fnRef.current = fn

  const run = useCallback(() => {
    const id = ++seq.current
    setState((s) => ({ ...s, loading: true, error: null }))
    return Promise.resolve()
      .then(() => fnRef.current())
      .then((data) => { if (id === seq.current) setState({ data, loading: false, error: null }); return data })
      .catch((error) => { if (id === seq.current) setState((s) => ({ ...s, loading: false, error })) })
  }, [])

  useEffect(() => {
    if (enabled) run()
    else setState({ data: undefined, loading: false, error: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps])

  const waitingForServer = enabled && RELOAD_WHEN_SERVER_UP.has(state.error?.code)
  useEffect(() => {
    if (!waitingForServer) return undefined
    const onStatus = (e) => { if (e.detail?.status === 'up') run() }
    window.addEventListener(SERVER_STATUS_EVENT, onStatus)
    return () => window.removeEventListener(SERVER_STATUS_EVENT, onStatus)
  }, [waitingForServer, run])

  const setData = useCallback((updater) => setState((s) => ({
    ...s, data: typeof updater === 'function' ? updater(s.data) : updater,
  })), [])

  return { ...state, reload: run, setData }
}

export function useDebounce(value, delay = 250) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

/** Filters ↔ URL query string. set({ a: 1, b: null }) removes b; resets page unless given. */
export function useQueryParams() {
  const [params, setParams] = useSearchParams()
  const values = Object.fromEntries(params.entries())
  const set = useCallback((patch, { keepPage = false } = {}) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === undefined || v === '' || v === false) next.delete(k)
        else next.set(k, String(v))
      }
      if (!keepPage && !('page' in patch)) next.delete('page')
      return next
    }, { replace: true })
  }, [setParams])
  return [values, set]
}

export function useDocumentTitle(title) {
  useEffect(() => {
    if (title) document.title = `${title} · ANF TECH`
  }, [title])
}
