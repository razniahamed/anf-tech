import { Link } from 'react-router'
import { BookX, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Button, Card, EmptyState } from '../../components/ui'
import { SearchBar } from '../../components/catalog'
import { PageTransition } from '../../components/motion'
import { useSettings } from '../../context/AppProviders'
import { useDocumentTitle } from '../../hooks'
import { formatPhone, telHref } from '../../utils'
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
  const wa = s['contact.whatsapp_number']
  const items = [
    wa && { icon: MessageCircle, label: t('content.whatsapp'), value: formatPhone(wa), href: `https://wa.me/${wa}` },
    s['contact.phone'] && { icon: Phone, label: t('content.phone'), value: formatPhone(s['contact.phone']), href: telHref(s['contact.phone']) },
    s['contact.email'] && { icon: Mail, label: t('content.email'), value: s['contact.email'], href: `mailto:${s['contact.email']}` },
    s['contact.address'] && { icon: MapPin, label: t('content.address'), value: s['contact.address'] },
  ].filter(Boolean)
  return (
    <PageTransition className="container-page max-w-4xl py-10">
      <h1 className="text-[32px] font-bold">{t('content.contactDocTitle')}</h1>
      <p className="mt-2 text-body">{t('content.contactSubtitle')}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {items.length === 0 && <p className="text-muted">{t('content.contactSoon')}</p>}
        {items.map(({ icon: Icon, label, value, href }) => (
          <Card key={label} className="flex items-start gap-4 p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand"><Icon className="size-5" /></span>
            <div>
              <p className="text-sm font-semibold text-muted">{label}</p>
              {href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="font-semibold text-ink hover:text-brand">{value}</a>
                : <p className="whitespace-pre-line font-semibold">{value}</p>}
            </div>
          </Card>
        ))}
      </div>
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
