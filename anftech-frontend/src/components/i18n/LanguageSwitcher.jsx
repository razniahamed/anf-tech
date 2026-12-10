import { motion } from 'motion/react'
import { useI18n } from '../../i18n'
import { cx } from '../../utils'

/**
 * Three separate, always-visible language options: தமிழ் · English · සිංහල.
 * The choice is saved by the LanguageProvider (localStorage). The active option is marked by a
 * sliding pill.
 *
 * Header: native names where there is room, short codes (TA/EN/SI) on small phones and at
 * 1024–1439px where the full main menu also has to fit. `full` (mobile menu) always shows names.
 */
export default function LanguageSwitcher({ full = false, className, id = 'lang' }) {
  const { lang, setLang, languages, t } = useI18n()
  return (
    <div role="group" aria-label={t('language.choose')}
      className={cx('relative flex items-center gap-0.5 rounded-full bg-mist p-1 ring-1 ring-line/70', full && 'w-full', className)}>
      {languages.map((l) => {
        const active = l.code === lang
        return (
          <button key={l.code} type="button" onClick={() => setLang(l.code)} aria-pressed={active}
            title={`${l.nativeName} (${l.englishName})`} aria-label={`${l.nativeName} – ${l.englishName}`}
            className={cx('relative flex h-8 items-center justify-center whitespace-nowrap rounded-full px-2.5 text-xs font-semibold transition-colors duration-200 sm:text-[13px]',
              full && 'h-10 flex-1 text-sm',
              active ? 'text-brand' : 'text-muted hover:text-ink')}>
            {active && <motion.span layoutId={`${id}-pill`} className="absolute inset-0 rounded-full bg-surface shadow-card ring-1 ring-line/60"
              transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
            <span className="relative">
              {full ? (
                <span lang={l.code}>{l.nativeName}</span>
              ) : (<>
                <span className="tracking-wide sm:hidden lg:inline min-[1440px]:hidden">{l.short}</span>
                <span lang={l.code} className="hidden sm:inline lg:hidden min-[1440px]:inline">{l.nativeName}</span>
              </>)}
            </span>
          </button>
        )
      })}
    </div>
  )
}
