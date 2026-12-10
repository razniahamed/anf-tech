/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Moon, Sun } from 'lucide-react'
import { useI18n } from '../../i18n'
import { cx } from '../../utils'

/**
 * Light / dark mode.
 * The choice is saved in localStorage ('anf.theme'); with no saved choice the device setting is used.
 * index.html applies the class before the first paint, so there is no white flash.
 */
const KEY = 'anf.theme'
const ThemeCtx = createContext({ theme: 'light', toggle: () => {}, setTheme: () => {} })
export const useTheme = () => useContext(ThemeCtx)

const initial = () => {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) return 'dark'
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch { return 'light' }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(initial)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#070b1a' : '#ffffff')
  }, [theme])

  // follow the device setting until the visitor picks a mode themselves
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mq) return undefined
    const onChange = (e) => { if (!localStorage.getItem(KEY)) setThemeState(e.matches ? 'dark' : 'light') }
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  const setTheme = useCallback((next) => {
    try { localStorage.setItem(KEY, next) } catch { /* private mode */ }
    const root = document.documentElement
    root.classList.add('theme-anim')
    window.setTimeout(() => root.classList.remove('theme-anim'), 450)
    setThemeState(next)
  }, [])
  const toggle = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme])

  return <ThemeCtx.Provider value={{ theme, setTheme, toggle }}>{children}</ThemeCtx.Provider>
}

/** Round sun / moon button. `full` shows a two-option switch with labels (used in the mobile menu). */
export function ThemeToggle({ className, full = false }) {
  const { theme, toggle, setTheme } = useTheme()
  const { t } = useI18n()
  const dark = theme === 'dark'

  if (full) {
    return (
      <div className={cx('grid grid-cols-2 gap-1 rounded-2xl bg-mist p-1 ring-1 ring-line', className)} role="radiogroup" aria-label={t('theme.label')}>
        {[['light', Sun, t('theme.light')], ['dark', Moon, t('theme.dark')]].map(([key, Icon, label]) => (
          <button key={key} role="radio" aria-checked={theme === key} onClick={() => setTheme(key)}
            className={cx('relative flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors',
              theme === key ? 'text-ink' : 'text-muted hover:text-ink')}>
            {theme === key && <motion.span layoutId="theme-pill" className="absolute inset-0 rounded-xl bg-surface shadow-card ring-1 ring-line" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <Icon className="relative size-4" aria-hidden /><span className="relative">{label}</span>
          </button>
        ))}
      </div>
    )
  }

  return (
    <button type="button" onClick={toggle} aria-label={dark ? t('theme.toLight') : t('theme.toDark')} title={dark ? t('theme.toLight') : t('theme.toDark')}
      className={cx('relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-ink ring-1 ring-line transition hover:bg-mist', className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={theme} initial={{ y: 14, opacity: 0, rotate: -60 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: -14, opacity: 0, rotate: 60 }}
          transition={{ duration: 0.25 }} className="flex">
          {dark ? <Moon className="size-[18px]" aria-hidden /> : <Sun className="size-[18px]" aria-hidden />}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
