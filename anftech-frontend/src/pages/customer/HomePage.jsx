import { Link } from 'react-router'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowRight, BookOpen, BookOpenCheck, FileText, GraduationCap, Languages, Layers, MessageCircle } from 'lucide-react'
import { Button, ErrorState, Skeleton } from '../../components/ui'
import { ACCENTS, BookCover, SelectionCard, mediumAccent } from '../../components/catalog'
import ContactDetails from '../../components/contact/ContactDetails'
import { Magnetic, Reveal, RevealGroup, RevealItem } from '../../components/motion'
import { useApi, useDocumentTitle } from '../../hooks'
import { useSettings } from '../../context/AppProviders'
import { catalogService } from '../../services/shopService'
import { paths } from '../../routes/paths'
import { cx, whatsappHref } from '../../utils'
import { ease } from '../../utils/motion'
import { useI18n } from '../../i18n'

// pre-filled first message for the hero WhatsApp link (kept in English, like the book enquiry message)
const WHATSAPP_GREETING = ['Hello ANF Tech,', '', 'I would like to know more about your free educational resources.'].join('\n')

function SectionHeading({ eyebrow, title, text, className }) {
  return (
    <Reveal as="div" className={cx('mx-auto mb-10 max-w-2xl text-center sm:mb-12', className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-3 text-[28px] font-bold sm:text-[38px]">{title}</h2>
      {text && <p className="mt-3 text-pretty text-[15px] leading-relaxed text-body sm:text-base">{text}</p>}
    </Reveal>
  )
}

const rise = (i) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: ease.out, delay: 0.08 + i * 0.09 },
})

/** Floating composition of real featured books + small labels. Decorative: hidden from screen readers. */
function HeroVisual({ books }) {
  const { t } = useI18n()
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const parallax = useTransform(scrollY, [0, 600], [0, reduce ? 0 : -40])
  const covers = books.slice(0, 3)
  const slots = [
    'left-[4%] top-[14%] w-[40%] -rotate-[8deg] z-10 animate-float-slow [animation-delay:-2s]',
    'left-[30%] top-[2%] w-[44%] rotate-[2deg] z-20 animate-float',
    'right-[2%] top-[20%] w-[38%] rotate-[9deg] z-10 animate-float-slow [animation-delay:-5s]',
  ]
  return (
    <motion.div style={{ y: parallax }} className="relative mx-auto aspect-[5/4] w-full max-w-[560px]" aria-hidden
      initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: ease.out, delay: 0.2 }}>
      {/* stage */}
      <div className="absolute inset-x-[6%] bottom-[4%] top-[18%] rounded-[40px] bg-gradient-to-b from-brand-50 to-surface ring-1 ring-brand-100" />
      <div className="absolute bottom-[10%] left-1/2 h-6 w-[70%] -translate-x-1/2 rounded-[100%] bg-navy/15 blur-xl" />
      {covers.length > 0 ? covers.map((b, i) => (
        <div key={b.id} className={cx('absolute', slots[i])}>
          <div className="aspect-[3/4] overflow-hidden rounded-lg shadow-float ring-1 ring-black/5">
            <BookCover imageUrl={b.coverImageUrl} title={b.name} subject={b.subjectName} grade={b.gradeName} medium={b.languageName} type={b.type?.name} />
          </div>
        </div>
      )) : (
        <div className="absolute left-[30%] top-[6%] w-[42%] animate-float">
          <div className="aspect-[3/4] overflow-hidden rounded-lg shadow-float"><BookCover title="ANF Tech" subject={t('home.chipModel')} grade={t('home.factGrades')} /></div>
        </div>
      )}
      {/* labels */}
      <div className="absolute bottom-[12%] left-0 z-30 flex animate-float items-center gap-2.5 rounded-2xl bg-surface/95 px-3.5 py-2.5 shadow-lift ring-1 ring-line backdrop-blur [animation-delay:-3s]">
        <span className="flex size-8 items-center justify-center rounded-xl bg-brand-50 text-brand"><FileText className="size-4" /></span>
        <span className="text-[13px] font-semibold text-ink">{t('home.chipModel')}</span>
      </div>
      <div className="absolute right-0 top-[4%] z-30 flex animate-float-slow items-center gap-2.5 rounded-2xl bg-surface/95 px-3.5 py-2.5 shadow-lift ring-1 ring-line backdrop-blur">
        <span className="flex size-8 items-center justify-center rounded-xl bg-[#fcf3e6] text-[#a65f0c] dark:bg-[#f59e0b]/15 dark:text-[#f5b544]"><Layers className="size-4" /></span>
        <span className="text-[13px] font-semibold text-ink">{t('home.chipPast')}</span>
      </div>
      <div className="absolute bottom-[2%] right-[6%] z-30 hidden animate-float-slow items-center gap-2.5 rounded-2xl bg-navy px-3.5 py-2.5 text-white shadow-float sm:flex [animation-delay:-6s]">
        <span className="flex size-8 items-center justify-center rounded-xl bg-[#1fa855]"><MessageCircle className="size-4" /></span>
        <span className="max-w-[11rem] text-[13px] font-semibold leading-snug">{t('home.chipWhatsapp')}</span>
      </div>
    </motion.div>
  )
}

function Hero({ data }) {
  const { t } = useI18n()
  const wa = useSettings()['contact.whatsapp_number']
  const books = data?.featured?.length ? data.featured : data?.newArrivals || []
  const facts = [
    { icon: Languages, title: t('home.factMediums'), sub: t('home.factMediumsSub'), acc: ACCENTS[1] },
    { icon: GraduationCap, title: t('home.factGrades'), sub: t('home.factGradesSub'), acc: ACCENTS[2] },
    { icon: BookOpenCheck, title: t('home.factTerms'), sub: t('home.factTermsSub'), acc: ACCENTS[3] },
  ]
  return (
    <section className="relative isolate overflow-hidden bg-surface">
      {/* background: blueprint grid + slow drifting glow */}
      <div className="bg-grid mask-fade-b pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="pointer-events-none absolute -right-40 -top-40 -z-10 size-[42rem] animate-drift rounded-full bg-brand-bright/10 blur-[110px]" aria-hidden />
      <div className="pointer-events-none absolute -left-40 bottom-0 -z-10 size-[28rem] rounded-full bg-[#7c4dff]/10 blur-[100px]" aria-hidden />
      <div className="pointer-events-none absolute bottom-10 right-1/4 -z-10 size-[22rem] animate-drift rounded-full bg-[#0ea5a4]/10 blur-[100px] [animation-delay:-8s]" aria-hidden />

      <div className="container-page grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-24 lg:pt-20">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <motion.p {...rise(0)} className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-body shadow-card ring-1 ring-line">
            <span className="flex gap-1" aria-hidden><span className="size-1.5 rounded-full bg-[#f59e0b]" /><span className="size-1.5 rounded-full bg-[#e8416f]" /><span className="size-1.5 rounded-full bg-[#2b5cff]" /></span>{t('home.eyebrow')}
          </motion.p>
          <motion.h1 {...rise(1)} className="mt-6 max-w-2xl text-balance font-display font-extrabold tracking-tight text-ink">
            <span className="block text-[40px] leading-[1.05] text-brand sm:text-[56px] lg:text-[64px]">ANF Tech</span>
            <span className="mt-2 block text-[26px] leading-[1.15] sm:text-[36px] lg:text-[40px]">{t('home.heroTitle')}</span>
          </motion.h1>
          <motion.p {...rise(2)} className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-body sm:text-[17px]">
            {t('home.heroSubtitle')}
          </motion.p>
          <motion.div {...rise(3)} className="mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Magnetic className="w-full sm:w-auto">
              <Button as={Link} to={paths.browse()} size="xl" icon={BookOpen} className="w-full rounded-full sm:w-auto">{t('home.ctaBrowse')}</Button>
            </Magnetic>
            <Button as={Link} to="/search" size="xl" variant="secondary" className="group rounded-full">
              {t('home.ctaExplore')}<ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </Button>
          </motion.div>
          {wa && (
            <motion.a {...rise(4)} href={whatsappHref(wa, WHATSAPP_GREETING)} target="_blank" rel="noopener noreferrer"
              className="group mt-5 inline-flex items-center gap-2.5 text-sm font-medium text-body transition hover:text-ink">
              <span className="flex size-7 items-center justify-center rounded-full bg-[#1fa855] text-white transition group-hover:scale-110"><MessageCircle className="size-3.5" /></span>
              <span>{t('home.whatsappPrompt')} <span className="font-semibold text-[#178f47] underline-offset-4 group-hover:underline">{t('home.whatsappCta')}</span></span>
            </motion.a>
          )}
          <motion.ul {...rise(5)} className="mt-10 grid w-full max-w-xl grid-cols-3 gap-3 border-t border-line pt-6 sm:gap-6">
            {facts.map(({ icon: Icon, title, sub, acc }) => (
              <li key={title} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:items-start sm:gap-3 sm:text-left">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--a)]/10 text-[var(--at)] dark:bg-[var(--a)]/20 dark:text-[var(--a)]" style={{ '--a': acc.c, '--at': acc.text }}><Icon className="size-[18px]" aria-hidden /></span>
                <span>
                  <span className="block font-display text-sm font-bold text-ink sm:text-[15px]">{title}</span>
                  <span className="block text-xs leading-snug text-muted">{sub}</span>
                </span>
              </li>
            ))}
          </motion.ul>
        </div>
        <div className="px-2 sm:px-8 lg:px-0">
          {data ? <HeroVisual books={books} /> : <Skeleton className="mx-auto aspect-[5/4] w-full max-w-[560px] rounded-[40px]" />}
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  const { t } = useI18n()
  const steps = [
    { icon: Languages, title: t('home.how1Title'), text: t('home.how1Text'), acc: ACCENTS[0] },
    { icon: GraduationCap, title: t('home.how2Title'), text: t('home.how2Text'), acc: ACCENTS[1] },
    { icon: BookOpen, title: t('home.how3Title'), text: t('home.how3Text'), acc: ACCENTS[2] },
    { icon: MessageCircle, title: t('home.how4Title'), text: t('home.how4Text'), acc: ACCENTS[5] },
  ]
  return (
    <section className="container-page mt-24 sm:mt-32">
      <SectionHeading eyebrow={t('home.howEyebrow')} title={t('home.howTitle')} text={t('home.howText')} />
      <RevealGroup as="ol" className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        <span className="absolute left-[12%] right-[12%] top-7 hidden h-0.5 rounded-full bg-gradient-to-r from-[#2b5cff]/30 via-[#0ea5a4]/30 to-[#1fa855]/30 lg:block" aria-hidden />
        {steps.map(({ icon: Icon, title, text, acc }, i) => (
          <RevealItem as="li" key={title} className="relative flex flex-col items-center rounded-3xl bg-surface px-6 pb-7 pt-7 text-center ring-1 ring-line lg:bg-transparent lg:pt-0 lg:ring-0">
            <span className="relative flex size-14 items-center justify-center rounded-2xl text-white lg:mt-0"
              style={{ background: acc.c, boxShadow: `0 14px 28px -12px ${acc.c}` }}>
              <Icon className="size-6" aria-hidden />
              <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-surface text-[11px] font-bold ring-4 ring-mist" style={{ color: acc.c }}>{i + 1}</span>
            </span>
            <h3 className="mt-5 text-lg font-bold">{title}</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-body">{text}</p>
          </RevealItem>
        ))}
      </RevealGroup>
      <Reveal as="div" className="mt-10 flex justify-center">
        <Button as={Link} to={paths.browse()} variant="secondary" size="lg" className="group rounded-full">
          {t('home.ctaBrowse')}<ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
        </Button>
      </Reveal>
    </section>
  )
}

/**
 * Homepage (top to bottom): hero (description + CTAs) → Choose your medium → How it works →
 * Contact details. Quick links / contact / WhatsApp follow in the site footer.
 */
export default function HomePage() {
  const { t } = useI18n()
  useDocumentTitle(t('home.docTitle'))
  const { data, loading, error, reload } = useApi(() => catalogService.home(), [])

  if (error) return <ErrorState error={error} onRetry={reload} />

  return (
    <div>
      <Hero data={data} />

      {/* CHOOSE YOUR MEDIUM */}
      <section className="container-page mt-20 sm:mt-28">
        <SectionHeading eyebrow={t('home.mediumEyebrow')} title={t('home.sectionMedium')} text={t('home.mediumText')} />
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-52 rounded-2xl" />)}</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3 lg:gap-6">
            {data.languages.map((l, i) => (
              <SelectionCard key={l.slug} variant="medium" index={i} to={paths.browse(l.slug)} title={l.name} subtitle={l.nativeName}
                image={l.imageUrl} icon={l.name[0]} watermark={(l.nativeName || l.name).split(' ')[0]} accent={mediumAccent(l.slug)} />
            ))}
          </div>
        )}
      </section>

      <HowItWorks />

      {/* CONTACT DETAILS */}
      <section className="container-page mt-24 sm:mt-32">
        <SectionHeading eyebrow={t('home.contactEyebrow')} title={t('home.sectionContact')} text={t('content.contactSubtitle')} />
        <ContactDetails />
      </section>
    </div>
  )
}
