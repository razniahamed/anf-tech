import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Languages } from 'lucide-react'
import { useI18n } from '../../i18n'
import { cx } from '../../utils'
import { duration, ease } from '../../utils/motion'

/** Header language picker (English / தமிழ் / සිංහල). The choice is saved by the LanguageProvider. */
export default function LanguageSwitcher({ className }) {
  const { lang, setLang, languages, t } = useI18n()
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const button = useRef(null)
  const menuId = useId()
  const current = languages.find((l) => l.code === lang) || languages[0]

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus() } }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    // focus the selected option so keyboard users land in the list
    requestAnimationFrame(() => box.current?.querySelector('[aria-checked="true"]')?.focus())
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const choose = (code) => { setLang(code); setOpen(false); button.current?.focus() }

  const onMenuKey = (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const items = [...box.current.querySelectorAll('[role="menuitemradio"]')]
    const i = items.indexOf(document.activeElement)
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
      : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items[next]?.focus()
  }

  return (
    <div ref={box} className={cx('relative', className)}>
      <button ref={button} type="button" onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
        aria-label={`${t('language.label')}: ${current.englishName}`} title={t('language.choose')}
        className={cx('flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition hover:bg-white/10',
          open && 'bg-white/10')}>
        <Languages className="size-5" aria-hidden />
        <span className="tabular tracking-wide">{current.short}</span>
        <ChevronDown className={cx('hidden size-3.5 opacity-70 transition-transform duration-200 sm:block', open && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div id={menuId} role="menu" aria-label={t('language.choose')} onKeyDown={onMenuKey}
            initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: duration.fast, ease: ease.out }}
            className="absolute right-0 top-full z-50 mt-2 w-56 origin-top-right overflow-hidden rounded-xl bg-white py-1.5 text-ink shadow-lift ring-1 ring-line">
            <p className="px-4 pb-1.5 pt-1 text-xs font-semibold uppercase tracking-wide text-muted">{t('language.choose')}</p>
            {languages.map((l) => {
              const active = l.code === lang
              return (
                <button key={l.code} type="button" role="menuitemradio" aria-checked={active} tabIndex={active ? 0 : -1}
                  onClick={() => choose(l.code)}
                  className={cx('flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-mist focus:bg-mist focus:outline-none',
                    active && 'bg-brand-50 hover:bg-brand-50')}>
                  <span className="min-w-0 flex-1">
                    <span lang={l.code} className={cx('block text-[15px] font-semibold leading-snug', active ? 'text-brand' : 'text-ink')}>{l.nativeName}</span>
                    {l.nativeName !== l.englishName && <span className="block text-xs leading-snug text-muted">{l.englishName}</span>}
                  </span>
                  {active && <Check className="size-4 shrink-0 text-brand" strokeWidth={3} aria-hidden />}
                </button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
