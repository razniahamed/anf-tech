/* eslint-disable react-refresh/only-export-components */
import { forwardRef, useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, PackageOpen, RefreshCw, X } from 'lucide-react'
import { cx } from '../../utils'
import { ORDER_STATUS, STOCK } from '../../utils/constants'
import { duration, ease } from '../../utils/motion'
import { useI18n } from '../../i18n'
import logo360 from '../../assets/images/anf-tech-logo-360.webp'
import logo720 from '../../assets/images/anf-tech-logo-720.webp'

// ------------------------------------------------------------------ Button
const variants = {
  primary: 'bg-brand text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_1px_2px_rgba(11,16,32,0.2)] hover:bg-brand-bright hover:shadow-lift active:bg-brand-deep',
  secondary: 'bg-surface text-ink ring-1 ring-inset ring-line shadow-card hover:ring-brand-200 hover:text-brand',
  ghost: 'text-body hover:bg-ink/5',
  danger: 'bg-danger text-white hover:bg-red-800',
  dark: 'bg-white/10 text-white ring-1 ring-inset ring-white/15 hover:bg-white/20',
  light: 'bg-surface text-ink shadow-float hover:bg-brand-50',
  whatsapp: 'bg-[#1fa855] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#178f47]',
}
// min-h (not h) so longer Tamil/Sinhala labels can wrap without overflowing; single-line buttons keep the same size
const sizes = { sm: 'min-h-9 rounded-lg px-3 py-1 text-sm', md: 'min-h-11 rounded-xl px-4 py-1.5 text-sm', lg: 'min-h-12 rounded-xl px-6 py-2 text-[15px]', xl: 'min-h-14 rounded-2xl px-7 py-2.5 text-base' }

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, icon: Icon, className, children, disabled, as: As = 'button', ...rest }, ref,
) {
  return (
    <As ref={ref} disabled={As === 'button' ? disabled || loading : undefined}
      className={cx('inline-flex select-none items-center justify-center gap-2 text-center font-semibold leading-snug transition duration-200 ease-out',
        'active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100', variants[variant], sizes[size], className)}
      {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : Icon && <Icon className="size-[1.1em] shrink-0" aria-hidden />}
      {children}
    </As>
  )
})

export function IconButton({ label, icon: Icon, className, ...rest }) {
  return (
    <button aria-label={label} title={label}
      className={cx('inline-flex size-10 items-center justify-center rounded-xl text-body transition hover:bg-ink/5 disabled:opacity-40', className)} {...rest}>
      <Icon className="size-5" aria-hidden />
    </button>
  )
}

// ------------------------------------------------------------------ Form controls
const control = 'block w-full rounded-xl border bg-surface px-3 text-[15px] text-ink placeholder:text-gray-400 transition duration-150 focus:border-brand-bright focus:outline-none focus:ring-2 focus:ring-brand-bright/25 disabled:bg-mist disabled:text-muted'

export function Field({ label, required, hint, error, children, className, htmlFor }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-body">
          {label}{required && <span className="ml-0.5 text-danger" aria-hidden>*</span>}
        </label>
      )}
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: duration.fast }} className="mt-1 text-sm text-danger" role="alert">{error}</motion.p>
        ) : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
      </AnimatePresence>
    </div>
  )
}

export const Input = forwardRef(function Input({ label, required, hint, error, className, inputClassName, ...rest }, ref) {
  const id = useId()
  return (
    <Field label={label} required={required} hint={hint} error={error} className={className} htmlFor={rest.id || id}>
      <input ref={ref} id={rest.id || id} aria-invalid={!!error} required={required}
        className={cx(control, 'h-11', error ? 'border-danger' : 'border-line', inputClassName)} {...rest} />
    </Field>
  )
})

export function Textarea({ label, required, hint, error, className, rows = 4, ...rest }) {
  const id = useId()
  return (
    <Field label={label} required={required} hint={hint} error={error} className={className} htmlFor={id}>
      <textarea id={id} rows={rows} aria-invalid={!!error}
        className={cx(control, 'py-2.5', error ? 'border-danger' : 'border-line')} {...rest} />
    </Field>
  )
}

export function Select({ label, required, hint, error, className, children, placeholder, ...rest }) {
  const id = useId()
  return (
    <Field label={label} required={required} hint={hint} error={error} className={className} htmlFor={id}>
      <select id={id} aria-invalid={!!error} className={cx(control, 'h-11 pr-8', error ? 'border-danger' : 'border-line')} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {children}
      </select>
    </Field>
  )
}

export function Checkbox({ label, className, ...rest }) {
  return (
    <label className={cx('inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-body', className)}>
      <input type="checkbox" className="size-4.5 rounded border-line accent-brand" {...rest} />
      <span>{label}</span>
    </label>
  )
}

export function Toggle({ checked, onChange, label, disabled, description }) {
  return (
    <label className={cx('flex cursor-pointer items-start justify-between gap-4', disabled && 'opacity-50')}>
      <span>
        <span className="block text-sm font-medium text-body">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={cx('relative h-6 w-11 shrink-0 rounded-full transition duration-200', checked ? 'bg-brand' : 'bg-gray-300')}>
        <span className={cx('absolute top-0.5 size-5 rounded-full bg-surface shadow transition-transform duration-200 ease-out',
          checked ? 'translate-x-5.5' : 'translate-x-0.5')} />
      </button>
    </label>
  )
}

// ------------------------------------------------------------------ Display
export function Card({ className, children, ...rest }) {
  return <div className={cx('rounded-2xl bg-surface shadow-card ring-1 ring-line/80', className)} {...rest}>{children}</div>
}

export function Badge({ className, children }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', className)}>{children}</span>
}

export function StatusBadge({ status }) {
  const { t } = useI18n()
  const s = ORDER_STATUS[status] || { label: status, cls: 'bg-gray-100' }
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={status} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast }}
        className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', s.cls)}>
        {ORDER_STATUS[status] ? t(`orderStatus.${status}`) : s.label}
      </motion.span>
    </AnimatePresence>
  )
}

export function AvailabilityBadge({ availability, quantity, className }) {
  const { t } = useI18n()
  const key = STOCK[availability] ? availability : 'IN_STOCK'
  const s = STOCK[key]
  const label = availability === 'LOW_STOCK' && quantity ? t('stock.onlyLeft', { count: quantity }) : t(`stock.${key}`)
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-xs font-semibold', s.text, className)}>
      <span className={cx('size-2 rounded-full', s.dot)} aria-hidden />{label}
    </span>
  )
}

export function Spinner({ className }) {
  const { t } = useI18n()
  return <Loader2 className={cx('size-6 animate-spin text-brand', className)} aria-label={t('ui.loading')} />
}

export function Skeleton({ className }) {
  return (
    <div className={cx('relative overflow-hidden rounded-lg bg-[#e9ecf3] dark:bg-white/[0.06]', className)} aria-hidden>
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent motion-safe:animate-shimmer" />
    </div>
  )
}

/** Line illustration for empty states: an open book on a soft disc, with the state's icon as a badge. */
export function EmptyIllustration({ icon: Icon = PackageOpen, className }) {
  return (
    <div className={cx('relative mx-auto h-32 w-44', className)} aria-hidden>
      <div className="absolute inset-x-4 bottom-0 top-3 rounded-full bg-gradient-to-b from-brand-50 to-transparent" />
      <svg viewBox="0 0 176 128" className="relative h-full w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 92 C 52 84, 72 86, 88 96 C 104 86, 124 84, 146 92 L 146 38 C 124 30, 104 32, 88 42 C 72 32, 52 30, 30 38 Z" fill="#fff" stroke="#bccdff" strokeWidth="2" />
        <path d="M88 42 V96" stroke="#bccdff" strokeWidth="2" />
        <path d="M42 50 C 54 46, 66 47, 76 52 M42 60 C 54 56, 66 57, 76 62 M42 70 C 54 66, 62 67, 70 70" stroke="#dde6ff" strokeWidth="2.5" />
        <path d="M100 52 C 110 47, 122 46, 134 50 M100 62 C 110 57, 122 56, 134 60" stroke="#dde6ff" strokeWidth="2.5" />
        <circle cx="30" cy="22" r="3" fill="#bccdff" /><circle cx="152" cy="18" r="2" fill="#2b5cff" opacity=".5" /><circle cx="160" cy="70" r="2.5" fill="#bccdff" />
      </svg>
      <span className="absolute -right-1 bottom-2 flex size-11 items-center justify-center rounded-2xl bg-surface text-brand shadow-lift ring-1 ring-line">
        <Icon className="size-5" />
      </span>
    </div>
  )
}

export function EmptyState({ icon: Icon = PackageOpen, title, message, action, className }) {
  return (
    <div className={cx('flex flex-col items-center px-6 py-14 text-center', className)}>
      <EmptyIllustration icon={Icon} className="mb-6" />
      <h3 className="text-lg font-bold">{title}</h3>
      {message && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{message}</p>}
      {action && <div className="mt-5 flex w-full justify-center">{action}</div>}
    </div>
  )
}

// connection problems detected in services/apiClient.js → translated explanation instead of the generic text
const CONNECTION_ERROR_KEYS = {
  SERVER_WAKING: 'ui.server.errWaking',
  OFFLINE: 'ui.server.errOffline',
  NETWORK: 'ui.server.errNetwork',
  REQUEST_UNCONFIRMED: 'ui.server.errUnconfirmed',
}

export function ErrorState({ error, onRetry, className }) {
  const { t } = useI18n()
  const connectionKey = CONNECTION_ERROR_KEYS[error?.code]
  return (
    <div className={cx('flex flex-col items-center px-6 py-14 text-center', className)} role="alert">
      <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-red-50 text-danger">
        <AlertTriangle className="size-8" aria-hidden />
      </div>
      <h3 className="text-lg font-semibold">{t('ui.errorTitle')}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{connectionKey ? t(connectionKey) : error?.status === 0 ? error.message : t('ui.errorText')}</p>
      {onRetry && <Button variant="secondary" className="mt-5" icon={RefreshCw} onClick={onRetry}>{t('ui.tryAgain')}</Button>}
    </div>
  )
}

export function Pagination({ page, totalPages, onChange, className }) {
  const { t } = useI18n()
  if (!totalPages || totalPages <= 1) return null
  return (
    <nav className={cx('flex items-center justify-center gap-2', className)} aria-label="Pagination">
      <IconButton label={t('ui.previousPage')} icon={ChevronLeft} disabled={page <= 0} onClick={() => onChange(page - 1)} />
      <span className="tabular px-2 text-sm text-body">{t('ui.pageOf', { page: page + 1, total: totalPages })}</span>
      <IconButton label={t('ui.nextPage')} icon={ChevronRight} disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)} />
    </nav>
  )
}

/**
 * Official ANF TECH badge (supplied transparent PNG, exported to WebP at 360/720 px wide).
 * Size it by WIDTH (e.g. "w-[150px]"); height follows the 1682×1153 aspect ratio and
 * object-contain guarantees it is never stretched. `decorative` hides it from screen readers.
 */
export function Logo({ className = 'w-[120px]', decorative = false, priority = false }) {
  return (
    <img src={logo360} srcSet={`${logo360} 360w, ${logo720} 720w`} sizes="(min-width: 1024px) 180px, 120px"
      alt={decorative ? '' : 'ANF TECH'} width={1682} height={1153}
      className={cx('block h-auto max-w-none select-none object-contain', className)}
      draggable={false} decoding="async" fetchPriority={priority ? 'high' : undefined} />
  )
}

export function Placeholder({ className }) {
  return (
    <div className={cx('flex h-full w-full items-center justify-center bg-mist', className)}>
      <Logo decorative className="w-16 opacity-30 grayscale" />
    </div>
  )
}

// ------------------------------------------------------------------ Overlays
export function useLockScroll(open) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])
}

export function useFocusTrap(open, ref, onClose) {
  useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement
    const el = ref.current
    const focusables = () => el?.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])') || []
    setTimeout(() => (focusables()[0] || el)?.focus(), 30)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
      if (e.key !== 'Tab') return
      const f = [...focusables()].filter((x) => !x.disabled)
      if (!f.length) return
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); prevFocus?.focus?.() }
  }, [open, ref, onClose])
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const { t } = useI18n()
  const ref = useRef(null)
  useLockScroll(open)
  useFocusTrap(open, ref, onClose)
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div className="absolute inset-0 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: duration.slow }} onClick={onClose} />
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
            initial={{ opacity: 0, scale: 0.96, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: duration.slow, ease: ease.out }}
            className={cx('relative max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-surface shadow-xl sm:rounded-2xl', widths[size])}>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-lg font-semibold">{title}</h2>
              <IconButton label={t('ui.close')} icon={X} onClick={onClose} />
            </div>
            <div className="px-5 py-4">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line bg-mist/60 px-5 py-3">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function Drawer({ open, onClose, title, children, side = 'right', className }) {
  const { t } = useI18n()
  const ref = useRef(null)
  useLockScroll(open)
  useFocusTrap(open, ref, onClose)
  const from = side === 'right' ? { x: '100%' } : { x: '-100%' }
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]">
          <motion.div className="absolute inset-0 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
            initial={from} animate={{ x: 0 }} exit={from} transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            className={cx('absolute top-0 flex h-full w-[88%] max-w-sm flex-col bg-surface shadow-2xl', side === 'right' ? 'right-0' : 'left-0', className)}>
            {title && (
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-lg font-semibold">{title}</h2>
                <IconButton label={t('ui.close')} icon={X} onClick={onClose} />
              </div>
            )}
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** Promise-based confirm dialog: const [confirm, dialog] = useConfirm(); if (await confirm({...})) … */
export function useConfirm() {
  const { t } = useI18n()
  const [state, setState] = useState(null)
  const confirm = useCallback((opts) => new Promise((resolve) => setState({ ...opts, resolve })), [])
  const close = (v) => { state?.resolve(v); setState(null) }
  const dialog = (
    <Modal open={!!state} onClose={() => close(false)} title={state?.title || t('ui.areYouSure')} size="sm"
      footer={<>
        <Button variant="ghost" onClick={() => close(false)}>{t('ui.cancel')}</Button>
        <Button variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{state?.confirmLabel || t('ui.confirm')}</Button>
      </>}>
      <p className="text-sm text-body">{state?.message}</p>
    </Modal>
  )
  return [confirm, dialog]
}

export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** Light header band with the blueprint grid, shared by the browse, search and materials pages. */
export function PageHeaderBand({ children, className }) {
  return (
    <div className={cx('relative isolate overflow-hidden border-b border-line bg-surface', className)}>
      <div className="bg-grid mask-fade-b pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden />
      <div className="pointer-events-none absolute -right-32 -top-32 -z-10 size-96 rounded-full bg-brand-bright/10 blur-[90px]" aria-hidden />
      <div className="pointer-events-none absolute -top-40 right-1/3 -z-10 size-80 rounded-full bg-[#7c4dff]/[0.07] blur-[90px]" aria-hidden />
      <div className="container-page pb-8 pt-6 sm:pb-10 sm:pt-8">{children}</div>
    </div>
  )
}
