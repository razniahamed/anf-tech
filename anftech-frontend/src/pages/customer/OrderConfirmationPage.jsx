import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { Copy, MessageCircle, Phone } from 'lucide-react'
import { Button, Card, EmptyState } from '../../components/ui'
import { CheckmarkDraw } from '../../components/motion'
import { useAuth, useSettings, useToast } from '../../context/AppProviders'
import { useDocumentTitle } from '../../hooks'
import { paths } from '../../routes/paths'
import { formatDateTime, formatLKR, formatPhone, storage, telHref } from '../../utils'
import { useI18n } from '../../i18n'

export default function OrderConfirmationPage() {
  const { t } = useI18n()
  useDocumentTitle(t('confirmation.docTitle'))
  const [order] = useState(() => storage.get('anf.lastOrder', null, true))
  const settings = useSettings()
  const { isCustomer } = useAuth()
  const toast = useToast()

  if (!order) {
    return <EmptyState className="py-24" title={t('confirmation.noneTitle')} message={t('confirmation.noneText')}
      action={<Button as={Link} to="/">{t('confirmation.goHome')}</Button>} />
  }
  const c = order.customer
  const copy = () => navigator.clipboard?.writeText(order.whatsapp?.message || '').then(() => toast.success(t('confirmation.copied')))
  const phone = order.shopPhone || settings['contact.phone']

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-2xl">
      <div className="flex flex-col items-center text-center">
        <CheckmarkDraw />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.32 }}>
          <h1 className="mt-4 text-[26px] font-bold sm:text-[32px]">{t('confirmation.created', { number: order.orderNumber })}</h1>
          <p className="mt-2 text-body">{t('confirmation.confirmedOnly')}</p>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.32 }} className="mt-8 space-y-4">
        {order.whatsapp ? (
          <Card className="p-5 text-center">
            <p className="mb-4 text-sm text-body">{t('confirmation.step2')}</p>
            <motion.div animate={{ scale: [1, 1.04, 1] }} transition={{ delay: 1.1, duration: 0.6 }}>
              <Button as="a" href={order.whatsapp.url} target="_blank" rel="noopener noreferrer" size="lg" icon={MessageCircle} className="w-full sm:w-auto">
                {t('confirmation.continueWhatsapp')}
              </Button>
            </motion.div>
            <button onClick={copy} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
              <Copy className="size-4" />{t('confirmation.copyInstead')}
            </button>
          </Card>
        ) : (
          <Card className="p-5 text-center">
            <p className="text-sm text-body">{t('confirmation.callToConfirm')}</p>
            {phone && <Button as="a" href={telHref(phone)} className="mt-3" icon={Phone}>{formatPhone(phone)}</Button>}
          </Card>
        )}

        <Card className="p-5">
          <div className="mb-4 flex flex-wrap justify-between gap-2 text-sm">
            <span className="font-semibold">{t('confirmation.order', { number: order.orderNumber })}</span>
            <span className="text-muted">{formatDateTime(order.createdAt)}</span>
          </div>
          <ul className="space-y-2 border-y border-line py-4 text-sm">
            {order.items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-3">
                <span>{i.quantity} × {i.productName}</span><span className="tabular shrink-0">{formatLKR(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between pt-3 font-bold"><span>{t('common.total')}</span><span className="tabular">{formatLKR(order.totalAmount)}</span></div>
          <p className="mt-1 text-xs text-muted">{order.deliveryNote}</p>
          <div className="mt-4 rounded-lg bg-mist p-3 text-sm text-body">
            <p className="font-semibold">{c.fullName} · {c.phone}</p>
            <p>{[c.addressLine1, c.addressLine2, c.city, t('confirmation.district', { district: c.district })].filter(Boolean).join(', ')}</p>
          </div>
        </Card>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {isCustomer && <Button as={Link} to={paths.myOrders} variant="secondary">{t('confirmation.viewOrders')}</Button>}
          <Button as={Link} to="/browse" variant="ghost">{t('common.continueShopping')}</Button>
        </div>
      </motion.div>
      </div>
    </div>
  )
}
