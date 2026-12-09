import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ShoppingCart, Trash2 } from 'lucide-react'
import { AvailabilityBadge, Button, Card, EmptyState, IconButton, Placeholder, Skeleton } from '../../components/ui'
import { QuantitySelector } from '../../components/catalog'
import { AnimatedNumber, PageTransition } from '../../components/motion'
import { useCart, useToast } from '../../context/AppProviders'
import { useDocumentTitle } from '../../hooks'
import { paths } from '../../routes/paths'
import { formatLKR } from '../../utils'
import { duration } from '../../utils/motion'
import { useI18n } from '../../i18n'

export function OrderSteps() {
  const { t } = useI18n()
  return (
    <ol className="space-y-2 text-sm text-body">
      {['cart.step1', 'cart.step2', 'cart.step3'].map((s, i) => (
        <li key={s} className="flex gap-2"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand">{i + 1}</span>{t(s)}</li>
      ))}
    </ol>
  )
}

export function Summary({ count, total, children }) {
  const { t } = useI18n()
  return (
    <Card className="p-5">
      <h2 className="mb-4 text-lg font-semibold">{t('cart.summary')}</h2>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-3"><dt>{t('cart.itemsCount', { count })}</dt><dd className="tabular">{formatLKR(total)}</dd></div>
        <div className="flex justify-between gap-3 text-muted"><dt>{t('cart.delivery')}</dt><dd className="text-right">{t('cart.deliveryValue')}</dd></div>
        <div className="flex justify-between border-t border-line pt-3 text-base font-bold">
          <dt>{t('common.total')}</dt><dd className="tabular"><AnimatedNumber value={Number(total)} format={formatLKR} /></dd>
        </div>
      </dl>
      {children}
    </Card>
  )
}

export default function CartPage() {
  const { t } = useI18n()
  useDocumentTitle(t('cart.docTitle'))
  const cart = useCart()
  const toast = useToast()
  const navigate = useNavigate()

  const change = (item, qty) => cart.update(item, qty).catch((e) => toast.error(e))
  const remove = (item) => cart.remove(item).then(() => toast.info(t('cart.removed', { name: item.name }))).catch((e) => toast.error(e))

  if (cart.loading && !cart.items.length) {
    return <div className="container-page space-y-3 py-8">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
  }
  if (!cart.items.length) {
    return (
      <EmptyState icon={ShoppingCart} className="py-24" title={t('cart.emptyTitle')} message={t('cart.emptyText')}
        action={<Button as={Link} to="/browse">{t('common.browseMaterials')}</Button>} />
    )
  }

  return (
    <PageTransition className="container-page py-8 pb-32 md:pb-8">
      <h1 className="mb-6 text-[28px] font-bold">{t('cart.title')}</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {cart.items.map((it) => (
                <motion.li key={it.productId} layout exit={{ opacity: 0, height: 0, marginTop: 0 }} transition={{ duration: duration.base }}
                  className="overflow-hidden">
                  <Card className="flex gap-4 p-3 sm:p-4">
                    <Link to={paths.product(it.slug)} className="h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-mist">
                      {it.coverImageUrl ? <img src={it.coverImageUrl} alt="" className="h-full w-full object-cover" /> : <Placeholder />}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={paths.product(it.slug)} className="line-clamp-2 font-semibold leading-snug hover:text-brand">{it.name}</Link>
                        <IconButton label={t('cart.remove', { name: it.name })} icon={Trash2} className="-mr-2 -mt-1 text-muted hover:text-danger" onClick={() => remove(it)} />
                      </div>
                      <p className="tabular mt-0.5 text-sm text-muted">{t('cart.each', { price: formatLKR(it.unitPrice) })}</p>
                      <AvailabilityBadge className="mt-1" availability={it.availability} quantity={it.availability === 'LOW_STOCK' ? it.maxQuantity : null} />
                      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <QuantitySelector size="sm" value={it.quantity} max={it.maxQuantity} onChange={(q) => change(it, q)} />
                        <span className="tabular font-bold">{formatLKR(it.lineTotal)}</span>
                      </div>
                    </div>
                  </Card>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <Link to="/browse" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            <ArrowLeft className="size-4" /> {t('common.continueShopping')}
          </Link>
        </div>
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Summary count={cart.itemCount} total={cart.total}>
            <Button size="lg" className="mt-5 hidden w-full md:flex" onClick={() => navigate(paths.checkout)}>{t('cart.proceed')}</Button>
          </Summary>
          <Card className="p-5"><h3 className="mb-3 text-sm font-semibold">{t('cart.whatNext')}</h3><OrderSteps /></Card>
        </div>
      </div>
      <div className="pb-safe fixed inset-x-0 bottom-16 z-30 flex items-center gap-3 border-t border-line bg-white px-4 py-3 md:hidden">
        <div><p className="text-xs text-muted">{t('common.total')}</p><p className="tabular font-bold">{formatLKR(cart.total)}</p></div>
        <Button className="ml-auto flex-1" onClick={() => navigate(paths.checkout)}>{t('cart.proceed')}</Button>
      </div>
    </PageTransition>
  )
}
