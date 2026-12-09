import { motion } from 'motion/react'
import { ErrorState, Skeleton } from '../../components/ui'
import { SelectionCard } from '../../components/catalog'
import ContactDetails from '../../components/contact/ContactDetails'
import { Reveal } from '../../components/motion'
import { useApi, useDocumentTitle } from '../../hooks'
import { catalogService } from '../../services/shopService'
import { paths } from '../../routes/paths'
import { cx } from '../../utils'
import { duration, ease } from '../../utils/motion'
import { useI18n } from '../../i18n'

function Section({ title, subtitle, children }) {
  return (
    <Reveal className="container-page mt-14">
      <div className="mb-6 text-center">
        <h2 className="text-[22px] font-bold sm:text-[28px]">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted sm:text-base">{subtitle}</p>}
      </div>
      {children}
    </Reveal>
  )
}

/**
 * Homepage (top to bottom): description → Choose your medium → Contact details.
 * Quick links / contact / WhatsApp follow in the site footer.
 */
export default function HomePage() {
  const { t } = useI18n()
  useDocumentTitle(t('home.docTitle'))
  const { data, loading, error, reload } = useApi(() => catalogService.home(), [])

  if (error) return <ErrorState error={error} onRetry={reload} />
  const hero = data?.hero || {}
  const withImage = !!hero.imageUrl

  return (
    <div className="pb-6">
      {/* HERO – main description */}
      <section className="relative overflow-hidden bg-gradient-to-br from-black via-[#061654] to-brand text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-brand-bright/30 blur-3xl" />
        <div className={cx('container-page relative grid items-center gap-8 py-12 md:py-16 lg:py-20', withImage && 'xl:grid-cols-2 xl:gap-16')}>
          <div className={cx('flex flex-col', withImage ? 'items-start' : 'items-center text-center')}>
            {[
              <h1 key="h" className="max-w-3xl text-balance font-display mx-auto text-[24px] font-bold leading-[1.2] tracking-tight text-white sm:text-[32px] lg:text-[38px]">
                <span className="block text-[30px] sm:text-[40px] lg:text-[48px]">ANF Tech</span>
                <span className="mt-1 block">{t('home.heroTitle')}</span>
              </h1>,
              <p key="p" className={cx('mt-4 max-w-2xl text-pretty text-base leading-relaxed text-white/80 sm:text-lg', !withImage && 'mx-auto')}>
                {t('home.heroSubtitle')}
              </p>,
            ].map((el, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: duration.reveal, ease: ease.out, delay: i * 0.08 }}>{el}</motion.div>
            ))}
          </div>
          {withImage && (
            <motion.img initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: ease.out }}
              src={hero.imageUrl} alt="" className="hidden aspect-[4/3] w-full rounded-2xl object-cover shadow-2xl md:block" />
          )}
        </div>
      </section>

      {/* CHOOSE YOUR MEDIUM */}
      <Section title={t('home.sectionMedium')}>
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {data.languages.map((l, i) => (
              <SelectionCard key={l.slug} index={i} to={paths.browse(l.slug)} title={l.name} subtitle={l.nativeName} image={l.imageUrl} icon={l.name[0]} />
            ))}
          </div>
        )}
      </Section>

      {/* CONTACT DETAILS */}
      <Section title={t('home.sectionContact')} subtitle={t('content.contactSubtitle')}>
        <ContactDetails />
      </Section>
    </div>
  )
}
