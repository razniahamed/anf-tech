import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, GraduationCap, Send, X } from 'lucide-react'
import { Button, Input, useFocusTrap, useLockScroll } from '../ui'
import { useAuth } from '../../context/AppProviders'
import { enquiryService } from '../../services/shopService'
import { fieldMap } from '../../services/apiClient'
import { isPhone, required, storage, validate } from '../../utils'
import { duration, ease } from '../../utils/motion'
import { useI18n } from '../../i18n'

/*
 * Display rules (final client requirements):
 *  A  first visit in a browser            → show
 *  B  closed without submitting           → hidden for the rest of this visit, shown again on the next visit
 *  C  submitted and saved by the server   → never shown again in this browser
 *  D  another browser                     → shown (each browser keeps its own flags)
 *  E  browser site data cleared           → shown (flags are gone)
 *  F  same browser after submitting       → not shown
 *
 * Browser storage holds no personal details:
 *  - VISITOR_KEY   (localStorage)   anonymous visitor token issued by the server on a successful save
 *  - SUBMITTED_KEY (localStorage)   "this browser has submitted" flag
 *  - SEEN_KEY      (sessionStorage) popup closed during the current visit
 */
const VISITOR_KEY = 'anf.visitor'
const SUBMITTED_KEY = 'anf.enquiry.submitted'
const SEEN_KEY = 'anf.enquiry.seen'
const OPEN_DELAY_MS = 700
const SUCCESS_CLOSE_MS = 2000

const completedInThisBrowser = () => !!(storage.get(SUBMITTED_KEY) || storage.get(VISITOR_KEY))

const EMPTY = { studentName: '', location: '', whatsappNumber: '' }
const rulesFor = (t) => ({
  studentName: [
    required(t('enquiry.errNameRequired')),
    [(v) => v.trim().length >= 2, t('enquiry.errNameShort')],
    [(v) => v.trim().length <= 100, t('enquiry.errNameLong')],
    [(v) => /^[\p{L}\p{M} .'-]+$/u.test(v.trim()), t('enquiry.errNameChars')],
  ],
  location: [
    required(t('enquiry.errLocationRequired')),
    [(v) => v.trim().length >= 2, t('enquiry.errLocationShort')],
    [(v) => v.trim().length <= 100, t('enquiry.errLocationLong')],
    [(v) => /^[\p{L}\p{M}0-9 .,'()-]+$/u.test(v.trim()), t('enquiry.errLocationChars')],
  ],
  whatsappNumber: [
    required(t('enquiry.errWhatsappRequired')),
    [isPhone, t('enquiry.errWhatsappInvalid')],
  ],
})

/**
 * "Welcome to ANF TECH!" popup on the public website. Completely optional: visitors can close it
 * at any time and the whole bookstore stays available. Submitting never creates an account or login.
 */
export default function StudentEnquiryPopup() {
  const { ready, isAdmin } = useAuth()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false) // true only after the server confirmed the save
  const ref = useRef(null)

  useEffect(() => {
    if (!ready || isAdmin) return
    if (completedInThisBrowser() || storage.get(SEEN_KEY, false, true)) return
    const t = setTimeout(() => setOpen(true), OPEN_DELAY_MS)
    return () => clearTimeout(t)
  }, [ready, isAdmin])

  // stable callback so the focus trap is not re-initialised (and focus moved) on every state change
  const live = useRef({ busy, done })
  live.current = { busy, done }
  const close = useCallback(() => {
    if (live.current.busy) return
    setOpen(false)
    // closed without submitting → don't interrupt again during this visit (shown again next visit)
    if (!live.current.done) storage.set(SEEN_KEY, true, true)
  }, [])

  useLockScroll(open)
  useFocusTrap(open, ref, close)

  useEffect(() => {
    if (!done) return
    const t = setTimeout(close, SUCCESS_CLOSE_MS)
    return () => clearTimeout(t)
  }, [done, close])

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
    setFormError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const errs = validate(form, rulesFor(t))
    setErrors(errs)
    if (Object.keys(errs).length) {
      ref.current?.querySelector(`[name="${Object.keys(errs)[0]}"]`)?.focus()
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const r = await enquiryService.submit({
        studentName: form.studentName.trim(),
        location: form.location.trim(),
        whatsappNumber: form.whatsappNumber.trim(),
      })
      // Only here – after the server confirmed the record is in the database – is this browser marked done.
      storage.set(SUBMITTED_KEY, true)
      if (r?.visitorToken) storage.set(VISITOR_KEY, r.visitorToken)
      setDone(true)
    } catch (err) {
      // Nothing is marked: the popup stays open so the visitor can retry (or close it).
      const fe = fieldMap(err)
      if (Object.keys(fe).length) setErrors(fe)
      // The popup never needs a login – never show a "log in" message here, whatever the server says.
      else if (err?.status === 401 || err?.status === 403) setFormError(`${t('enquiry.notSaved')} ${t('enquiry.tryLater')}`)
      else setFormError(`${t('enquiry.notSaved')} ${err?.message || t('enquiry.tryAgainText')}`)
    } finally {
      setBusy(false)
    }
  }

  const firstName = form.studentName.trim().split(' ')[0]

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6">
          <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }} transition={{ duration: duration.slow }} onClick={close} aria-hidden />
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby="enquiry-title" aria-describedby="enquiry-subtitle" tabIndex={-1}
            initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: duration.slow, ease: ease.out }}
            className="relative w-full max-w-[440px] overflow-hidden rounded-2xl bg-surface shadow-xl ring-1 ring-black/5">
            <div className="h-1 bg-gradient-to-r from-brand via-brand-bright to-brand" aria-hidden />

            <div className="max-h-[calc(100dvh-3rem)] overflow-y-auto px-5 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
              <div className="flex items-start gap-3 pr-8">
                <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
                  <GraduationCap className="size-5" aria-hidden />
                </span>
                <div>
                  <h2 id="enquiry-title" className="text-lg font-bold leading-snug text-ink sm:text-xl">{t('enquiry.title')}</h2>
                  <p id="enquiry-subtitle" className="mt-0.5 text-sm leading-snug text-muted">
                    {t('enquiry.subtitle')}
                  </p>
                </div>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {done ? (
                  <motion.div key="done" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="mt-5 flex items-center gap-3 rounded-xl bg-green-50 px-4 py-3.5" role="status" aria-live="polite">
                    <CheckCircle2 className="size-6 shrink-0 text-success" aria-hidden />
                    <div>
                      <p className="text-sm font-semibold text-ink">{firstName ? t('enquiry.thankYouName', { name: firstName }) : t('enquiry.thankYou')}</p>
                      <p className="text-sm text-body">{t('enquiry.saved')}</p>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form key="form" onSubmit={submit} noValidate exit={{ opacity: 0 }} className="mt-4 space-y-3">
                    <Input label={t('enquiry.studentName')} name="studentName" required autoComplete="name" maxLength={100}
                      placeholder={t('enquiry.studentNamePlaceholder')} value={form.studentName} onChange={set('studentName')} error={errors.studentName} />
                    <Input label={t('enquiry.location')} name="location" required autoComplete="address-level2" maxLength={100}
                      placeholder={t('enquiry.locationPlaceholder')} value={form.location} onChange={set('location')} error={errors.location} />
                    <Input label={t('enquiry.whatsapp')} name="whatsappNumber" required type="tel" inputMode="tel" autoComplete="tel" maxLength={16}
                      placeholder={t('enquiry.whatsappPlaceholder')} value={form.whatsappNumber} onChange={set('whatsappNumber')} error={errors.whatsappNumber} />
                    {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger" role="alert">{formError}</p>}
                    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
                      <Button type="button" variant="ghost" onClick={close} disabled={busy} className="sm:flex-1">{t('enquiry.skip')}</Button>
                      <Button type="submit" icon={Send} loading={busy} className="sm:flex-[1.4]">{formError ? t('enquiry.tryAgain') : t('enquiry.submit')}</Button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Last in DOM order so keyboard focus starts on the first field */}
            <button type="button" onClick={close} aria-label={t('ui.close')}
              className="absolute right-2.5 top-3.5 flex size-9 items-center justify-center rounded-full text-muted transition hover:bg-mist hover:text-ink">
              <X className="size-5" aria-hidden />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
