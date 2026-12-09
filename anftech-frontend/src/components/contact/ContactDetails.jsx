import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Card } from '../ui'
import { useSettings } from '../../context/AppProviders'
import { useI18n } from '../../i18n'
import { cx, formatPhone, telHref, whatsappHref } from '../../utils'

/** WhatsApp / phone / email / address cards from Admin → Settings. Used on the homepage and the Contact page. */
export default function ContactDetails({ className }) {
  const s = useSettings()
  const { t } = useI18n()
  const wa = s['contact.whatsapp_number']
  const items = [
    wa && { icon: MessageCircle, label: t('content.whatsapp'), value: formatPhone(wa), href: whatsappHref(wa) },
    s['contact.phone'] && { icon: Phone, label: t('content.phone'), value: formatPhone(s['contact.phone']), href: telHref(s['contact.phone']) },
    s['contact.email'] && { icon: Mail, label: t('content.email'), value: s['contact.email'], href: `mailto:${s['contact.email']}` },
    s['contact.address'] && { icon: MapPin, label: t('content.address'), value: s['contact.address'] },
  ].filter(Boolean)

  if (!items.length) return <p className="text-center text-muted">{t('content.contactSoon')}</p>
  return (
    <div className={cx('grid gap-4 sm:grid-cols-2', items.length > 2 && 'lg:grid-cols-4', className)}>
      {items.map(({ icon: Icon, label, value, href }) => (
        <Card key={label} className="flex flex-col items-center px-5 py-6 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand"><Icon className="size-5" aria-hidden /></span>
          <p className="mt-3 text-sm font-semibold text-muted">{label}</p>
          {href
            ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                className="mt-1 break-words font-semibold text-ink hover:text-brand">{value}</a>
            : <p className="mt-1 whitespace-pre-line break-words font-semibold text-ink">{value}</p>}
        </Card>
      ))}
    </div>
  )
}
