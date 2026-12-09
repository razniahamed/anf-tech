import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { ArrowRight, BookOpen, History, MessageCircle, ShieldCheck, Truck } from 'lucide-react'
import { Button, ErrorState, Select, Skeleton } from '../../components/ui'
import { ProductGrid, SelectionCard } from '../../components/catalog'
import { Reveal } from '../../components/motion'
import { useApi, useDocumentTitle } from '../../hooks'
import { catalogService } from '../../services/shopService'
import { lastBrowse, paths } from '../../routes/paths'
import { duration, ease } from '../../utils/motion'
import { useI18n } from '../../i18n'

function Section({ title, to, children }) {
  const { t } = useI18n()
  return (
    <Reveal className="container-page mt-14">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="text-[22px] font-bold sm:text-[28px]">{title}</h2>
        {to && <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline">{t('common.viewAll')} <ArrowRight className="size-4" /></Link>}
      </div>
      {children}
    </Reveal>
  )
}

function QuickPicker({ languages }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const [lang, setLang] = useState('')
  const [grade, setGrade] = useState('')
  const [grades, setGrades] = useState([])
  useEffect(() => {
    setGrade('')
    if (!lang) { setGrades([]); return }
    catalogService.grades(lang).then(setGrades).catch(() => setGrades([]))
  }, [lang])
  return (
    <form className="mt-8 grid w-full max-w-xl items-center gap-2 rounded-xl bg-white/10 p-3 backdrop-blur sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
      onSubmit={(e) => { e.preventDefault(); if (lang && grade) navigate(paths.browse(lang, grade)); else if (lang) navigate(paths.browse(lang)) }}>
      <Select aria-label={t('common.medium')} value={lang} onChange={(e) => setLang(e.target.value)} placeholder={t('home.chooseMedium')}>
        {languages.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
      </Select>
      <Select aria-label={t('common.grade')} value={grade} onChange={(e) => setGrade(e.target.value)} placeholder={t('home.chooseGrade')} disabled={!lang}>
        {grades.map((g) => <option key={g.slug} value={g.slug}>{g.name}</option>)}
      </Select>
      <Button type="submit" disabled={!lang} variant="primary" className="bg-brand-bright hover:bg-white hover:text-brand sm:min-w-20">{t('home.go')}</Button>
    </form>
  )
}

export default function HomePage() {
  const { t, tx } = useI18n()
  useDocumentTitle(t('home.docTitle'))
  const { data, loading, error, reload } = useApi(() => catalogService.home(), [])
  const last = lastBrowse.get()

  if (error) return <ErrorState error={error} onRetry={reload} />
  const hero = data?.hero || {}

  return (
    <div className="pb-6">
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-black via-[#061654] to-brand text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-brand-bright/30 blur-3xl" />
        <div className="container-page relative grid items-center gap-8 py-12 md:py-14 xl:grid-cols-2 xl:gap-16 lg:py-16">
          <div>
            {[
              <h1 key="h" className="max-w-2xl text-balance font-display text-[28px] font-bold leading-[1.18] tracking-tight text-white sm:text-[38px] lg:text-[44px]">
                {t('home.heroTitle')}
              </h1>,
              <p key="p" className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-white/80 sm:text-lg">
                {t('home.heroSubtitle')}
              </p>,
              <div key="b" className="mt-7 flex flex-wrap gap-3">
                <Button as={Link} to="/browse" size="lg" variant="secondary" className="ring-0" icon={BookOpen}>{tx(hero.buttonText, 'home.browseBooks')}</Button>
                <Button as={Link} to="/search" size="lg" variant="dark">{t('home.search')}</Button>
              </div>,
            ].map((el, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: duration.reveal, ease: ease.out, delay: i * 0.08 }}>{el}</motion.div>
            ))}
            {data && <QuickPicker languages={data.languages} />}
            {last?.subject && (
              <Link to={paths.browse(last.language, last.grade, last.subject)}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm hover:bg-white/20">
                <History className="size-4" /> {t('home.continue', { label: last.label })}
              </Link>
            )}
          </div>
          <motion.div initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: ease.out }}
            className="hidden w-full md:block">
            {hero.imageUrl
              ? <img src={hero.imageUrl} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover shadow-2xl" />
              : (
                <div className="grid grid-cols-4 gap-3 xl:grid-cols-2 xl:gap-4">
                  {[ShieldCheck, Truck, MessageCircle, BookOpen].map((Icon, i) => (
                    <div key={i} className="flex min-h-[124px] flex-col items-center justify-center rounded-2xl bg-white/10 p-4 text-center ring-1 ring-white/15 xl:min-h-[156px]">
                      <Icon className="mb-3 size-9 text-white" />
                      <p className="text-sm font-medium text-white/90">{t(['home.featureQuality', 'home.featureDelivery', 'home.featureWhatsapp', 'home.featureGrades'][i])}</p>
                    </div>
                  ))}
                </div>
              )}
          </motion.div>
        </div>
      </section>

      {/* MEDIUMS */}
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

      {(loading || data.featured.length > 0) && (
        <Section title={t('home.sectionFeatured')} to="/search?featured=true"><ProductGrid loading={loading} products={data?.featured || []} count={4} /></Section>
      )}

      {data?.popularSubjects?.length > 0 && (
        <Section title={t('home.sectionPopular')}>
          <div className="flex flex-wrap gap-2">
            {data.popularSubjects.map((s) => (
              <Link key={s.slug} to={`/search?subject=${s.slug}`}
                className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-brand-bright">
                {s.name}
              </Link>
            ))}
          </div>
        </Section>
      )}

      {(loading || data.newArrivals.length > 0) && (
        <Section title={t('home.sectionNew')} to="/search?sort=newest"><ProductGrid loading={loading} products={data?.newArrivals || []} count={4} /></Section>
      )}
      {data?.bestSellers?.length > 0 && (
        <Section title={t('home.sectionBest')}><ProductGrid products={data.bestSellers} /></Section>
      )}

      <Section title={t('home.sectionHow')}>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <li key={n} className="rounded-xl bg-white p-5 ring-1 ring-line">
              <span className="flex size-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{n}</span>
              <h3 className="mt-3 font-semibold">{t(`home.step${n}Title`)}</h3>
              <p className="mt-1 text-sm text-muted">{t(`home.step${n}Text`)}</p>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  )
}
