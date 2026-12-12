import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AlertTriangle, Loader2, RefreshCw, WifiOff, X } from 'lucide-react'
import { getServerStatus, retryServerConnection, SERVER_STATUS_EVENT } from '../../services/apiClient'
import { useI18n } from '../../i18n'
import { duration, ease } from '../../utils/motion'

const CONTENT = {
  waking: { icon: Loader2, iconClass: 'animate-spin text-brand-bright', title: 'ui.server.wakingTitle', text: 'ui.server.wakingText' },
  down: { icon: AlertTriangle, iconClass: 'text-danger', title: 'ui.server.downTitle', text: 'ui.server.downText' },
  offline: { icon: WifiOff, iconClass: 'text-danger', title: 'ui.server.offlineTitle', text: 'ui.server.offlineText' },
}

// Where the notice sits, so it never covers the logo, the header, the navigation or form fields:
//  1. login / sign-up pages (AuthLayout): inside #server-status-slot, in the normal page flow above the form card
//     (on phones with a top margin that clears the theme toggle in the corner)
//  2. pages with the site or admin header: fixed just BELOW the tallest the header can be
//     (mobile 64 px · tablet 36 px contact strip + 64 px · desktop 36 px + 72 px; the admin header is 64 px)
//  3. anything else: fixed at the bottom
// Fixed placements use z-[70]: above the header, bottom tab bar and page bars (z-30/40), below the menu
// drawer (z-80), dialogs (z-90) and toasts (z-100) – an open navigation menu or dialog always stays on top.
const SLOT_ID = 'server-status-slot'
const BELOW_HEADER = 'top-[calc(env(safe-area-inset-top)+4.5rem)] md:top-[6.75rem] lg:top-[7.25rem]'
const AT_BOTTOM = 'bottom-[calc(env(safe-area-inset-bottom)+1rem)]'

function findPlacement() {
  if (typeof document === 'undefined') return { slot: null, hasHeader: true }
  return { slot: document.getElementById(SLOT_ID), hasHeader: Boolean(document.querySelector('header')) }
}

/**
 * Notice shown while the API is waking up after a quiet period, has not answered in time, or the device
 * is offline. It disappears by itself once the server answers and can be dismissed until the status changes.
 */
export default function ServerStatusBanner() {
  const { t } = useI18n()
  const reduceMotion = useReducedMotion()
  const [status, setStatus] = useState(getServerStatus)
  const [dismissed, setDismissed] = useState(null)
  const [placement, setPlacement] = useState(findPlacement)

  useEffect(() => {
    const onStatus = (e) => {
      setPlacement(findPlacement())   // decide where to appear before showing
      setStatus(e.detail.status)
      setDismissed(null)              // a new status shows again
    }
    window.addEventListener(SERVER_STATUS_EVENT, onStatus)
    setStatus(getServerStatus())     // in case it changed before this mounted
    return () => window.removeEventListener(SERVER_STATUS_EVENT, onStatus)
  }, [])

  const content = CONTENT[status]
  const visible = Boolean(content) && dismissed !== status
  const Icon = content?.icon

  // this component sits outside the router, so follow page changes (login page ↔ site page) while it is shown
  useEffect(() => {
    if (!visible) return undefined
    const check = () => setPlacement((prev) => {
      const next = findPlacement()
      return next.slot === prev.slot && next.hasHeader === prev.hasHeader ? prev : next
    })
    check()
    const id = setInterval(check, 500)
    return () => clearInterval(id)
  }, [visible])

  const { slot, hasHeader } = placement
  const inFlow = Boolean(slot && slot.isConnected)
  const fromAbove = inFlow || hasHeader

  const notice = (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div key={status}
          initial={{ opacity: 0, y: fromAbove ? -12 : 12 }} animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: fromAbove ? -8 : 8, transition: { duration: duration.fast, ease: ease.in } }}
          transition={{ duration: duration.base, ease: ease.out }}
          className={`pointer-events-auto relative flex w-full max-w-md items-start gap-2.5 overflow-hidden rounded-xl bg-surface p-3 pr-10 shadow-lift ring-1 ring-line sm:gap-3 sm:p-4 sm:pr-11 ${inFlow ? 'mb-4 mt-12 sm:mt-0' : ''}`}>
          <Icon className={`mt-0.5 size-5 shrink-0 ${content.iconClass}`} aria-hidden />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold leading-snug text-ink">{t(content.title)}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-muted sm:text-sm sm:leading-relaxed">{t(content.text)}</p>
            {status === 'down' && (
              <button type="button" onClick={retryServerConnection}
                className="mt-2 inline-flex min-h-9 items-center gap-1.5 font-semibold text-brand hover:underline">
                <RefreshCw className="size-4" aria-hidden />{t('ui.tryAgain')}
              </button>
            )}
          </div>
          <button type="button" onClick={() => setDismissed(status)} aria-label={t('ui.dismiss')}
            className="absolute right-1.5 top-1.5 flex size-9 items-center justify-center rounded-lg text-muted hover:text-ink">
            <X className="size-4" aria-hidden />
          </button>
          {status === 'waking' && !reduceMotion && (
            <motion.span aria-hidden className="absolute bottom-0 left-0 h-0.5 w-1/3 bg-brand-bright/70"
              initial={{ x: '-100%' }} animate={{ x: '300%' }}
              transition={{ duration: 1.6, ease: 'easeInOut', repeat: Infinity }} />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )

  if (inFlow) return createPortal(<div role="status" aria-live="polite">{notice}</div>, slot)
  return (
    <div className={`pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-3 ${hasHeader ? BELOW_HEADER : AT_BOTTOM}`}
         role="status" aria-live="polite">
      {notice}
    </div>
  )
}
