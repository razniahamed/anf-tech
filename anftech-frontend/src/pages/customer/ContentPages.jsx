import { Link } from 'react-router'
import { BookOpen, BookOpenCheck, BookX, GraduationCap, Languages } from 'lucide-react'
import { Button, EmptyState, PageHeaderBand } from '../../components/ui'
import ContactDetails from '../../components/contact/ContactDetails'
import { SearchBar } from '../../components/catalog'
import { Magnetic, PageTransition, RevealGroup, RevealItem } from '../../components/motion'
import { useSettings } from '../../context/AppProviders'
import { useDocumentTitle } from '../../hooks'
import { useI18n } from '../../i18n'

export function AboutPage() {
  const { t, tx } = useI18n()
  useDocumentTitle(t('content.aboutDocTitle'))
  const s = useSettings()
  const facts = [
    { icon: Languages, title: t('home.factMediums'), sub: t('home.factMediumsSub') },
    { icon: GraduationCap, title: t('home.factGrades'), sub: t('home.factGradesSub') },
    { icon: BookOpenCheck, title: t('home.factTerms'), sub: t('home.factTermsSub') },
  ]
  return (
    <>
      <PageHeaderBand>
        <p className="eyebrow">{t('nav.about')}</p>
        <h1 className="mt-2 max-w-3xl text-[32px] font-extrabold tracking-tight sm:text-[48px]">{t('content.aboutTitle', { name: s['business.name'] || 'ANF TECH' })}</h1>
        <p className="mt-3 max-w-2xl text-base text-body sm:text-[17px]">{t('home.heroTitle')}</p>
      </PageHeaderBand>
      <PageTransition className="container-page pt-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
          <div className="rounded-3xl bg-surface p-7 ring-1 ring-line sm:p-10">
            <p className="whitespace-pre-line text-pretty text-[17px] leading-[1.8] text-body">{tx(s['about.content'], 'content.aboutText')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic><Button as={Link} to="/browse" size="lg" icon={BookOpen} className="rounded-full">{t('home.ctaBrowse')}</Button></Magnetic>
              <Button as={Link} to="/contact" variant="secondary" size="lg" className="rounded-full">{t('content.contactUs')}</Button>
            </div>
          </div>
          <RevealGroup as="ul" className="grid content-start gap-4">
            {facts.map(({ icon: Icon, title, sub }) => (
              <RevealItem as="li" key={title} className="flex items-center gap-5 rounded-3xl bg-surface p-6 ring-1 ring-line">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-white" style={{ background: ['#7c4dff', '#0ea5a4', '#f59e0b'][facts.findIndex((f) => f.title === title)] }}><Icon className="size-5" /></span>
                <span>
                  <span className="block font-display text-lg font-bold text-ink">{title}</span>
                  <span className="block text-sm text-muted">{sub}</span>
                </span>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </PageTransition>
    </>
  )
}

export function ContactPage() {
  const { t } = useI18n()
  useDocumentTitle(t('content.contactDocTitle'))
  const s = useSettings()
  return (
    <>
      <PageHeaderBand className="text-center">
        <p className="eyebrow">{t('home.contactEyebrow')}</p>
        <h1 className="mt-2 text-[32px] font-extrabold tracking-tight sm:text-[48px]">{t('content.contactDocTitle')}</h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-body sm:text-[17px]">{t('content.contactSubtitle')}</p>
      </PageHeaderBand>
      <PageTransition className="container-page max-w-7xl pt-12">
        <ContactDetails />
        {s['contact.map_embed_url'] && (
          <iframe title={t('content.map')} src={s['contact.map_embed_url']} className="mt-8 h-96 w-full rounded-3xl border-0 ring-1 ring-line" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        )}
      </PageTransition>
    </>
  )
}

export function NotFoundPage() {
  const { t } = useI18n()
  useDocumentTitle(t('content.notFoundDocTitle'))
  return (
    <div className="container-page py-20">
      <p className="text-center font-display text-[96px] font-extrabold leading-none tracking-tighter text-brand/10 sm:text-[140px]" aria-hidden>404</p>
      <EmptyState className="-mt-6 pt-0" icon={BookX} title={t('content.notFoundTitle')} message={t('content.notFoundText')}
        action={<div className="flex w-full max-w-md flex-col gap-3"><SearchBar /><Button as={Link} to="/browse">{t('common.browseMaterials')}</Button></div>} />
    </div>
  )
}
