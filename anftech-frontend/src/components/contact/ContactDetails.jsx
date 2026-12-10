import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { RevealGroup, RevealItem } from '../motion'
import { useSettings } from '../../context/AppProviders'
import { useI18n } from '../../i18n'
import { cx, formatPhone, telHref, whatsappHref } from '../../utils'

/**
 * WhatsApp / phone / email / address cards from Admin → Settings (centred content).
 * Every card is navy with its own colour (WhatsApp green, phone blue, email gold, address violet).
 * Used on the homepage and the Contact page.
 */
export default function ContactDetails({ className }) {
  const s = useSettings()
  const { t } = useI18n()
  const wa = s['contact.whatsapp_number']
  const items = [
    wa && { key: 'wa', icon: MessageCircle, label: t('content.whatsapp'), value: formatPhone(wa), href: whatsappHref(wa), color: '#1fa855' },
    s['contact.phone'] && { key: 'phone', icon: Phone, label: t('content.phone'), value: formatPhone(s['contact.phone']), href: telHref(s['contact.phone']), color: '#2b5cff' },
    s['contact.email'] && { key: 'email', icon: Mail, label: t('content.email'), value: s['contact.email'], href: `mailto:${s['contact.email']}`, color: '#e0a21f' },
    s['contact.address'] && { key: 'addr', icon: MapPin, label: t('content.address'), value: s['contact.address'], color: '#8b5cf6' },
  ].filter(Boolean)

  if (!items.length) return <p className="text-center text-muted">{t('content.contactSoon')}</p>
  return (
    <RevealGroup className={cx('grid gap-4 sm:grid-cols-2', items.length > 2 && 'lg:grid-cols-4', className)}>
      {items.map(({ key, icon: Icon, label, value, href, color }) => {
        const Tag = href ? 'a' : 'div'
        return (
          <RevealItem key={key} className="h-full">
            <Tag {...(href ? { href, target: href.startsWith('http') ? '_blank' : undefined, rel: 'noopener noreferrer' } : {})}
              className="group relative flex h-full flex-col items-center overflow-hidden rounded-3xl bg-navy px-6 pb-7 pt-8 text-center text-white shadow-float dark:ring-1 dark:ring-white/[0.07] transition duration-300 hover:-translate-y-1">
              {/* coloured glow in the corner – grows on hover */}
              <span className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full opacity-30 blur-2xl transition duration-500 group-hover:scale-125 group-hover:opacity-45"
                style={{ background: color }} aria-hidden />
              {href && <ArrowUpRight className="absolute right-5 top-5 size-4 text-white/50 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" aria-hidden />}
              <span className="relative flex size-12 items-center justify-center rounded-2xl text-white shadow-lg transition duration-300 group-hover:scale-110"
                style={{ background: color, boxShadow: `0 10px 24px -8px ${color}` }}>
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="relative mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-white/55">{label}</p>
              <p className="relative mt-2 max-w-[16rem] text-balance whitespace-pre-line break-words font-display text-[17px] font-bold leading-snug text-white">{value}</p>
            </Tag>
          </RevealItem>
        )
      })}
    </RevealGroup>
  )
}
