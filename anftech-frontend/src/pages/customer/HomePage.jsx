import { Link } from 'react-router'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowRight, BookOpen, BookOpenCheck, FileText, GraduationCap, Languages, Layers, MessageCircle } from 'lucide-react'
import { Button, ErrorState, Skeleton } from '../../components/ui'
import { ACCENTS, SelectionCard, mediumAccent } from '../../components/catalog'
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
    <Reveal as="div" className={cx('mx-auto mb-10 max-w-3xl text-center sm:mb-14', className)}>
      {eyebrow && <p className="eyebrow lg:text-[13px]">{eyebrow}</p>}
      <h2 className="mt-3 text-balance text-[30px] font-bold sm:text-[40px] lg:text-[46px]">{title}</h2>
      {text && <p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-relaxed text-body sm:text-lg">{text}</p>}
    </Reveal>
  )
}

const rise = (i) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: ease.out, delay: 0.08 + i * 0.09 },
})

// ANF Tech's own printed covers (public/hero). Order = left, front-centre, right.
const COVERS = [
  { src: '/hero/cover-01.webp', w: 720, h: 1058 }, // Grade 11 O/L first term test papers – English medium
  { src: '/hero/cover-02.webp', w: 720, h: 1019 }, // Grade 1 Module 01
  { src: '/hero/cover-03.webp', w: 720, h: 1027 }, // Grade 7 first term papers – Tamil medium
]

/**
 * A printed cover rendered as a real book: 3D tilt, spine crease, page edges, gloss and layered shadow.
 * Straightens and lifts slightly on hover.
 */
function Book3D({ src, w, h, tilt }) {
  return (
    <div className="group/book [perspective:1400px]">
      <div className="relative transition-transform duration-700 ease-out [transform-style:preserve-3d] group-hover/book:![transform:rotateY(0deg)_rotateZ(0deg)_translateY(-10px)]"
        style={{ transform: tilt }}>
        {/* page block peeking out on the right */}
        <div className="absolute -right-[5%] bottom-[1.5%] top-[1.5%] w-[8%] rounded-r-md bg-[repeating-linear-gradient(90deg,#fdfdfb_0px,#fdfdfb_2px,#d9dce3_3px)] shadow-[inset_-2px_0_4px_rgba(0,0,0,0.12)]" />
        <div className="relative overflow-hidden rounded-l-[3px] rounded-r-lg shadow-[0_1px_2px_rgba(0,0,0,0.25),0_12px_24px_-6px_rgba(7,11,26,0.45),0_36px_60px_-18px_rgba(18,56,196,0.45)]">
          <img src={src} alt="" width={w} height={h} loading="eager" decoding="async" className="block h-auto w-full" />
          {/* spine: dark edge + highlight crease */}
          <span className="pointer-events-none absolute inset-y-0 left-0 w-[9%] bg-[linear-gradient(90deg,rgba(0,0,0,0.45)_0%,rgba(0,0,0,0.12)_35%,rgba(255,255,255,0.35)_55%,rgba(0,0,0,0.18)_75%,transparent_100%)]" />
          {/* glossy lamination */}
          <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.45)_0%,rgba(255,255,255,0.08)_28%,transparent_45%,transparent_75%,rgba(0,0,0,0.12)_100%)]" />
          {/* moving shine on hover */}
          <span className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/40 to-transparent transition-all duration-1000 ease-out group-hover/book:left-[150%]" />
          <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/10" />
        </div>
      </div>
    </div>
  )
}

/** Floating composition of the shop's real book covers + small labels. Decorative: hidden from screen readers. */
function HeroVisual() {
  const { t } = useI18n()
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const parallax = useTransform(scrollY, [0, 600], [0, reduce ? 0 : -40])
  const slots = [
    { cls: 'left-[2%] top-[16%] w-[38%] z-10 animate-float-slow [animation-delay:-2s]', tilt: 'rotateY(22deg) rotateZ(-5deg)' },
    { cls: 'left-[29%] top-[3%] w-[43%] z-20 animate-float', tilt: 'rotateY(-8deg) rotateZ(1.5deg)' },
    { cls: 'right-[1%] top-[19%] w-[37%] z-10 animate-float-slow [animation-delay:-5s]', tilt: 'rotateY(-24deg) rotateZ(5deg)' },
  ]
  return (
    <motion.div style={{ y: parallax }} className="relative mx-auto aspect-[5/4] w-full max-w-[640px] lg:max-w-[760px] xl:max-w-[860px] 2xl:max-w-[940px]" aria-hidden
      initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: ease.out, delay: 0.2 }}>
      {/* stage: coloured glow + soft podium */}
      <div className="absolute left-1/2 top-[42%] size-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(43,92,255,0.28),transparent_65%)] blur-2xl" />
      <div className="absolute right-[8%] top-[8%] size-[38%] rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.22),transparent_65%)] blur-2xl" />
      <div className="absolute bottom-[6%] left-1/2 h-[16%] w-[86%] -translate-x-1/2 rounded-[100%] bg-gradient-to-b from-brand-100/70 to-transparent ring-1 ring-brand-100/60 dark:from-brand-100/40" />
      <div className="absolute bottom-[11%] left-1/2 h-8 w-[74%] -translate-x-1/2 rounded-[100%] bg-navy/30 blur-2xl dark:bg-black/60" />
      {COVERS.map((c, i) => (
        <div key={c.src} className={cx('absolute', slots[i].cls)}>
          <Book3D {...c} tilt={slots[i].tilt} />
        </div>
      ))}
      {/* labels */}
      <div className="absolute bottom-[12%] left-0 z-30 hidden animate-float sm:flex items-center gap-2.5 rounded-2xl bg-surface/95 px-3.5 py-2.5 shadow-lift ring-1 ring-line backdrop-blur [animation-delay:-3s] xl:gap-3 xl:px-4 xl:py-3">
        <span className="flex size-8 items-center justify-center rounded-xl bg-brand-50 text-brand xl:size-10"><FileText className="size-4 xl:size-5" /></span>
        <span className="text-[13px] font-semibold text-ink xl:text-[15px]">{t('home.chipModel')}</span>
      </div>
      <div className="absolute right-0 top-[4%] z-30 hidden animate-float-slow sm:flex items-center gap-2.5 rounded-2xl bg-surface/95 px-3.5 py-2.5 shadow-lift ring-1 ring-line backdrop-blur xl:gap-3 xl:px-4 xl:py-3">
        <span className="flex size-8 items-center justify-center rounded-xl bg-[#fcf3e6] text-[#a65f0c] dark:bg-[#f59e0b]/15 dark:text-[#f5b544] xl:size-10"><Layers className="size-4 xl:size-5" /></span>
        <span className="text-[13px] font-semibold text-ink xl:text-[15px]">{t('home.chipPast')}</span>
      </div>
      <div className="absolute bottom-[2%] right-[6%] z-30 hidden animate-float-slow items-center gap-2.5 rounded-2xl bg-navy px-3.5 py-2.5 text-white shadow-float sm:flex [animation-delay:-6s] xl:gap-3 xl:px-4 xl:py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#1fa855] xl:size-10"><MessageCircle className="size-4 xl:size-5" /></span>
        <span className="max-w-[11rem] text-[13px] font-semibold leading-snug xl:max-w-[13rem] xl:text-[15px]">{t('home.chipWhatsapp')}</span>
      </div>
    </motion.div>
  )
}

function Hero({ data }) {
  const { t } = useI18n()
  const wa = useSettings()['contact.whatsapp_number']
  const facts = [
    { icon: Languages, title: t('home.factMediums'), sub: t('home.factMediumsSub'), acc: ACCENTS[1] },
    { icon: GraduationCap, title: t('home.factGrades'), sub: t('home.factGradesSub'), acc: ACCENTS[2] },
    { icon: BookOpenCheck, title: t('home.factTerms'), sub: t('home.factTermsSub'), acc: ACCENTS[3] },
  ]
  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-b from-[#d6e2ff] via-[#e4ecff] to-[#edf2ff] dark:from-surface dark:via-surface dark:to-surface">
      {/* background: blueprint grid + slow drifting glow */}
      <div className="bg-grid mask-fade-b pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="pointer-events-none absolute -right-40 -top-40 -z-10 size-[42rem] animate-drift rounded-full bg-brand-bright/10 blur-[110px]" aria-hidden />
      <div className="pointer-events-none absolute -left-40 bottom-0 -z-10 size-[28rem] rounded-full bg-[#7c4dff]/10 blur-[100px]" aria-hidden />
      <div className="pointer-events-none absolute bottom-10 right-1/4 -z-10 size-[22rem] animate-drift rounded-full bg-[#0ea5a4]/10 blur-[100px] [animation-delay:-8s]" aria-hidden />

      <div className="container-page grid items-center gap-12 pb-16 pt-12 sm:pt-16 lg:min-h-[calc(100svh-72px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-16 xl:gap-16 2xl:gap-20">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <motion.h1 {...rise(0)} className="max-w-3xl text-balance break-words font-display font-extrabold tracking-tight text-ink">
            <span className="block text-[46px] leading-[1.05] text-brand sm:text-[64px] lg:text-[72px] xl:text-[84px]">ANF Tech</span>
            <span className="hero-title mt-2 block text-[28px] leading-[1.15] sm:text-[40px] lg:text-[42px] xl:text-[50px] 2xl:text-[56px]">{t('home.heroTitle')}</span>
          </motion.h1>
          <motion.p {...rise(1)} className="mt-6 max-w-2xl text-pretty text-[17px] leading-relaxed text-body sm:text-lg xl:mt-8 xl:text-xl xl:leading-relaxed">
            {t('home.heroSubtitle')}
          </motion.p>
          <motion.div {...rise(2)} className="mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center xl:mt-10 xl:gap-4">
            <Magnetic className="w-full sm:w-auto">
              <Button as={Link} to={paths.browse()} size="xl" icon={BookOpen} className="w-full rounded-full sm:w-auto">{t('home.ctaBrowse')}</Button>
            </Magnetic>
            <Button as={Link} to="/search" size="xl" variant="secondary" className="group rounded-full">
              {t('home.ctaExplore')}<ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </Button>
          </motion.div>
          {wa && (
            <motion.a {...rise(3)} href={whatsappHref(wa, WHATSAPP_GREETING)} target="_blank" rel="noopener noreferrer"
              className="group mt-6 inline-flex max-w-2xl items-center gap-3 text-[15px] font-medium text-body transition hover:text-ink xl:text-base">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#1fa855] text-white transition group-hover:scale-110"><MessageCircle className="size-4" /></span>
              <span>{t('home.whatsappPrompt')} <span className="font-semibold text-[#178f47] underline-offset-4 group-hover:underline">{t('home.whatsappCta')}</span></span>
            </motion.a>
          )}
          <motion.ul {...rise(4)} className="mt-10 grid w-full max-w-2xl grid-cols-3 gap-3 border-t border-line pt-7 sm:gap-6 xl:mt-12">
            {facts.map(({ icon: Icon, title, sub, acc }) => (
              <li key={title} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:items-start sm:gap-3 sm:text-left">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--a)]/10 text-[var(--at)] dark:bg-[var(--a)]/20 dark:text-[var(--a)] sm:size-11" style={{ '--a': acc.c, '--at': acc.text }}><Icon className="size-5" aria-hidden /></span>
                <span>
                  <span className="block font-display text-[15px] font-bold text-ink sm:text-lg">{title}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-muted sm:text-sm">{sub}</span>
                </span>
              </li>
            ))}
          </motion.ul>
        </div>
        <div className="px-2 sm:px-8 lg:px-0 lg:pl-4">
          <HeroVisual />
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
      <RevealGroup as="ol" className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        <span className="absolute left-[12%] right-[12%] top-8 hidden h-0.5 rounded-full bg-gradient-to-r from-[#2b5cff]/30 via-[#0ea5a4]/30 to-[#1fa855]/30 lg:block" aria-hidden />
        {steps.map(({ icon: Icon, title, text, acc }, i) => (
          <RevealItem as="li" key={title} className="relative flex flex-col items-center rounded-3xl bg-surface px-6 pb-8 pt-8 text-center ring-1 ring-line lg:bg-transparent lg:pt-0 lg:ring-0">
            <span className="relative flex size-16 items-center justify-center rounded-2xl text-white lg:mt-0"
              style={{ background: acc.c, boxShadow: `0 14px 28px -12px ${acc.c}` }}>
              <Icon className="size-7" aria-hidden />
              <span className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full bg-surface text-xs font-bold ring-4 ring-[#edf2ff] dark:ring-mist" style={{ color: acc.c }}>{i + 1}</span>
            </span>
            <h3 className="mt-6 text-xl font-bold">{title}</h3>
            <p className="mt-2.5 max-w-sm text-[15px] leading-relaxed text-body lg:text-base">{text}</p>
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
    // soft brand-blue page background (light mode); pb + negative mb carry it down to the footer, which has mt-24
    <div className="-mb-24 bg-[#edf2ff] pb-24 dark:bg-transparent">
      <Hero data={data} />

      {/* CHOOSE YOUR MEDIUM */}
      <section className="container-page mt-20 sm:mt-28">
        <SectionHeading eyebrow={t('home.mediumEyebrow')} title={t('home.sectionMedium')} text={t('home.mediumText')} />
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-3 lg:gap-6">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-52 rounded-2xl lg:h-64" />)}</div>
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
