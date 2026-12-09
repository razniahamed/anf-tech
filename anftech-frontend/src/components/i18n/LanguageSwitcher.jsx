import { Languages } from 'lucide-react'
import { useI18n } from '../../i18n'
import { cx } from '../../utils'

/**
 * Three separate, always-visible language options: தமிழ் · English · සිංහල.
 * The choice is saved by the LanguageProvider (localStorage).
 *
 * Header: native names where there is room, short codes (TA/EN/SI) on small phones and at
 * 1024–1439px where the full main menu also has to fit. `full` (mobile menu) always shows names.
 */
export default function LanguageSwitcher({ full = false, className }) {
  const { lang, setLang, languages, t } = useI18n()
  return (
    <div role="group" aria-label={t('language.choose')}
      className={cx('flex items-center gap-0.5 rounded-lg bg-white/10 p-0.5', full && 'w-full', className)}>
      {!full && <Languages className="mx-1 hidden size-4 shrink-0 text-white/70 2xl:block" aria-hidden />}
      {languages.map((l) => {
        const active = l.code === lang
        return (
          <button key={l.code} type="button" onClick={() => setLang(l.code)} aria-pressed={active}
            title={`${l.nativeName} (${l.englishName})`} aria-label={`${l.nativeName} – ${l.englishName}`}
            className={cx('flex h-9 items-center justify-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition sm:text-sm',
              full && 'h-10 flex-1 text-sm',
              active ? 'bg-white text-brand shadow-sm' : 'text-white/80 hover:bg-white/15 hover:text-white')}>
            {full ? (
              <span lang={l.code}>{l.nativeName}</span>
            ) : (<>
              <span className="tracking-wide sm:hidden lg:inline min-[1440px]:hidden">{l.short}</span>
              <span lang={l.code} className="hidden sm:inline lg:hidden min-[1440px]:inline">{l.nativeName}</span>
            </>)}
          </button>
        )
      })}
    </div>
  )
}
