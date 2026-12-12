/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { authService, settingsService } from '../services/shopService'
import { ensureCsrf, SESSION_ENDED_EVENT } from '../services/apiClient'
import { storage } from '../utils'
import { OFFICIAL_CONTACT } from '../utils/constants'
import { duration, ease } from '../utils/motion'
import { LanguageProvider, useI18n } from '../i18n'
import { ThemeProvider } from '../components/theme'
import ServerStatusBanner from '../components/ui/ServerStatusBanner'

// ============================================================ Toasts
const ToastCtx = createContext(null)
export const useToast = () => useContext(ToastCtx)

function ToastProvider({ children }) {
  const { t: tr } = useI18n()
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const push = useCallback((type, message, opts = {}) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-3), { id, type, message, action: opts.action }])
    setTimeout(() => dismiss(id), opts.duration ?? 4000)
  }, [dismiss])
  const api = useMemo(() => ({
    success: (m, o) => push('success', m, o),
    error: (m, o) => push('error', typeof m === 'string' ? m : m?.message || tr('ui.genericError'), o),
    info: (m, o) => push('info', m, o),
  }), [push, tr])

  const icons = { success: CheckCircle2, error: XCircle, info: Info }
  const colors = { success: 'text-success', error: 'text-danger', info: 'text-brand-bright' }
  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:inset-x-auto md:bottom-auto md:right-4 md:top-4 md:items-end"
           aria-live="polite" role="status">
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const Icon = icons[t.type]
            return (
              <motion.div key={t.id} layout
                initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: duration.fast, ease: ease.in } }}
                transition={{ duration: duration.base, ease: ease.out }}
                className="pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl bg-surface p-4 shadow-lift ring-1 ring-line">
                <Icon className={`mt-0.5 size-5 shrink-0 ${colors[t.type]}`} aria-hidden />
                <div className="flex-1 text-sm text-body">
                  <p>{t.message}</p>
                  {t.action && (
                    <button onClick={() => { t.action.onClick(); dismiss(t.id) }} className="mt-1 font-semibold text-brand hover:underline">
                      {t.action.label}
                    </button>
                  )}
                </div>
                <button onClick={() => dismiss(t.id)} className="text-muted hover:text-ink" aria-label={tr('ui.dismiss')}><X className="size-4" /></button>
                <motion.span className="absolute bottom-0 left-0 h-0.5 bg-brand-bright/60" initial={{ width: '100%' }}
                  animate={{ width: 0 }} transition={{ duration: 4, ease: 'linear' }} />
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

// ============================================================ Settings
const SettingsCtx = createContext({})
export const useSettings = () => useContext(SettingsCtx)

function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => storage.get('anf.settings', {}))
  useEffect(() => {
    settingsService.public().then((s) => { setSettings(s); storage.set('anf.settings', s) }).catch(() => {})
  }, [])
  // empty contact settings fall back to the official number so WhatsApp/phone links never disappear
  const value = useMemo(() => {
    const v = { ...settings }
    for (const [k, def] of Object.entries(OFFICIAL_CONTACT)) if (!v[k]) v[k] = def
    return v
  }, [settings])
  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>
}

// ============================================================ Auth
const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    ensureCsrf()
    // 204 (guest) resolves with an empty body → null user. Login is optional on the public site.
    authService.me().then((u) => setUser(u || null)).catch(() => setUser(null)).finally(() => setReady(true))
  }, [])

  // A 401 from any API call means the session is gone: continue as a guest instead of blocking the page.
  // Admin pages react to user=null by redirecting to /admin/login, so admin access stays protected.
  const toast = useToast()
  const { t } = useI18n()
  const userRef = useRef(user)
  useEffect(() => { userRef.current = user }, [user])
  useEffect(() => {
    const onEnded = () => {
      if (!userRef.current) return
      if (userRef.current.role === 'CUSTOMER') toast.info(t('ui.sessionEnded'))
      userRef.current = null
      setUser(null)
    }
    window.addEventListener(SESSION_ENDED_EVENT, onEnded)
    return () => window.removeEventListener(SESSION_ENDED_EVENT, onEnded)
  }, [toast, t])

  const value = useMemo(() => ({
    user,
    ready,
    isCustomer: user?.role === 'CUSTOMER',
    isAdmin: user?.role === 'STAFF' || user?.role === 'SUPER_ADMIN',
    isSuperAdmin: user?.role === 'SUPER_ADMIN',
    login: async (body) => { const u = await authService.login(body); setUser(u); return u },
    adminLogin: async (body) => { const u = await authService.adminLogin(body); setUser(u); return u },
    register: async (body) => { const u = await authService.register(body); setUser(u); return u },
    logout: async () => { await authService.logout().catch(() => {}); setUser(null) },
    setUser,
  }), [user, ready])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

// Cart/checkout were removed (orders are now made on WhatsApp). Clear what older visits left in the browser.
for (const key of ['anf.cart', 'anf.checkoutDraft']) storage.remove(key)
storage.remove('anf.lastOrder', true)

export default function AppProviders({ children }) {
  return (
    <ThemeProvider>
    <LanguageProvider>
      <ToastProvider>
        <ServerStatusBanner />
        <SettingsProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </SettingsProvider>
      </ToastProvider>
    </LanguageProvider>
    </ThemeProvider>
  )
}
