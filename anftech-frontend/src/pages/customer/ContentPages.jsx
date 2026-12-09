import { Link } from 'react-router'
import { BookX } from 'lucide-react'
import { Button, Card, EmptyState } from '../../components/ui'
import ContactDetails from '../../components/contact/ContactDetails'
import { SearchBar } from '../../components/catalog'
import { PageTransition } from '../../components/motion'
import { useSettings } from '../../context/AppProviders'
import { useDocumentTitle } from '../../hooks'
import { useI18n } from '../../i18n'

export function AboutPage() {
  const { t, tx } = useI18n()
  useDocumentTitle(t('content.aboutDocTitle'))
  const s = useSettings()
  return (
    <PageTransition className="container-page py-10">
      <h1 className="text-[32px] font-bold">{t('content.aboutTitle', { name: s['business.name'] || 'ANF TECH' })}</h1>
      <Card className="mt-6 max-w-3xl p-6 sm:p-8">
        <p className="whitespace-pre-line text-base leading-relaxed text-body">
          {tx(s['about.content'], 'content.aboutText')}
        </p>
      </Card>
      <div className="mt-6 flex flex-wrap gap-3"><Button as={Link} to="/browse">{t('common.browseMaterials')}</Button><Button as={Link} to="/contact" variant="secondary">{t('content.contactUs')}</Button></div>
    </PageTransition>
  )
}

export function ContactPage() {
  const { t } = useI18n()
  useDocumentTitle(t('content.contactDocTitle'))
  const s = useSettings()
  return (
    <PageTransition className="container-page max-w-5xl py-10">
      <div className="text-center">
        <h1 className="text-[32px] font-bold">{t('content.contactDocTitle')}</h1>
        <p className="mt-2 text-body">{t('content.contactSubtitle')}</p>
      </div>
      <ContactDetails className="mt-8" />
      {s['contact.map_embed_url'] && (
        <iframe title={t('content.map')} src={s['contact.map_embed_url']} className="mt-6 h-80 w-full rounded-xl border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      )}
    </PageTransition>
  )
}

export function NotFoundPage() {
  const { t } = useI18n()
  useDocumentTitle(t('content.notFoundDocTitle'))
  return (
    <div className="container-page py-16">
      <EmptyState icon={BookX} title={t('content.notFoundTitle')} message={t('content.notFoundText')}
        action={<div className="flex w-full max-w-md flex-col gap-3"><SearchBar /><Button as={Link} to="/browse">{t('common.browseMaterials')}</Button></div>} />
    </div>
  )
}
