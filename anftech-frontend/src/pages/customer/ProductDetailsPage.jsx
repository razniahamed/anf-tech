import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { BookX } from 'lucide-react'
import { AvailabilityBadge, Badge, Button, EmptyState, ErrorState, Modal, Placeholder, Skeleton } from '../../components/ui'
import { AddToCartButton, Breadcrumbs, ProductGrid, QuantitySelector } from '../../components/catalog'
import { PageTransition, Reveal } from '../../components/motion'
import { useApi, useDocumentTitle } from '../../hooks'
import { productService } from '../../services/shopService'
import { paths } from '../../routes/paths'
import { cx, formatLKR } from '../../utils'
import { duration } from '../../utils/motion'
import { useI18n } from '../../i18n'

function Gallery({ images, name }) {
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState(false)
  const { t } = useI18n()
  const img = images[active]
  return (
    <div>
      <button className="relative block aspect-[3/4] w-full overflow-hidden rounded-xl bg-white ring-1 ring-line" onClick={() => img && setZoom(true)}
        aria-label={img ? t('product.enlarge') : undefined} disabled={!img}>
        <AnimatePresence mode="wait" initial={false}>
          {img ? (
            <motion.img key={img.url} src={img.url} alt={img.altText || name} className="h-full w-full object-contain"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.base }} />
          ) : <Placeholder key="ph" />}
        </AnimatePresence>
      </button>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((im, i) => (
            <button key={im.id} onClick={() => setActive(i)} aria-label={t('product.showImage', { n: i + 1 })}
              className={cx('h-20 w-16 shrink-0 overflow-hidden rounded-lg ring-2 transition', i === active ? 'ring-brand-bright' : 'ring-transparent opacity-70 hover:opacity-100')}>
              <img src={im.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <Modal open={zoom} onClose={() => setZoom(false)} title={name} size="lg">
        {img && <img src={img.url} alt={img.altText || name} className="mx-auto max-h-[75vh] object-contain" />}
      </Modal>
    </div>
  )
}

export default function ProductDetailsPage() {
  const { slug } = useParams()
  const { data: p, loading, error, reload } = useApi(() => productService.get(slug), [slug])
  const related = useApi(() => productService.related(slug), [slug])
  const [qty, setQty] = useState(1)
  const { t } = useI18n()
  useDocumentTitle(p?.name)

  if (error?.status === 404) {
    return <EmptyState icon={BookX} className="py-24" title={t('product.unavailableTitle')}
      message={t('product.unavailableText')} action={<Button as={Link} to="/browse">{t('common.browseMaterials')}</Button>} />
  }
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading) {
    return (
      <div className="container-page grid gap-8 py-8 md:grid-cols-2">
        <Skeleton className="aspect-[3/4] rounded-xl" />
        <div className="space-y-4"><Skeleton className="h-6 w-24" /><Skeleton className="h-10" /><Skeleton className="h-6 w-40" /><Skeleton className="h-32" /></div>
      </div>
    )
  }

  const out = p.availability === 'OUT_OF_STOCK'
  const max = Math.max(1, p.maxOrderQuantity)
  const path = [p.language.name, p.grade.name, p.subject.name, p.term?.name, p.unit && t('common.unit', { n: String(p.unit.unitNumber).padStart(2, '0') })].filter(Boolean)

  return (
    <PageTransition className="container-page py-8 pb-28 md:pb-8">
      <Breadcrumbs items={[
        { label: t('common.home'), to: '/' },
        { label: p.language.name, to: paths.browse(p.language.slug) },
        { label: p.grade.name, to: paths.browse(p.language.slug, p.grade.slug) },
        { label: p.subject.name, to: paths.browse(p.language.slug, p.grade.slug, p.subject.slug) },
        ...(p.term ? [{ label: p.term.name, to: paths.browse(p.language.slug, p.grade.slug, p.subject.slug, p.term.slug) }] : []),
        { label: p.name },
      ]} />
      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <Gallery images={p.images} name={p.name} />
        <div>
          <Badge className="bg-brand-50 text-brand">{p.type.name}</Badge>
          <h1 className="mt-3 text-[26px] font-bold sm:text-[32px]">{p.name}</h1>
          {(p.author || p.publisher) && <p className="mt-2 text-sm text-muted">{[p.author && t('product.by', { author: p.author }), p.publisher].filter(Boolean).join(' · ')}</p>}
          <div className="mt-5 flex items-center gap-4">
            <span className="tabular text-3xl font-bold">{formatLKR(p.price)}</span>
            <AvailabilityBadge availability={p.availability} quantity={p.stockQuantity} className="text-sm" />
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {path.map((x) => <span key={x} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-body ring-1 ring-line">{x}</span>)}
          </div>
          {p.shortDescription && <p className="mt-5 text-body">{p.shortDescription}</p>}
          <div className="mt-6 hidden items-center gap-3 md:flex">
            {!out && <QuantitySelector value={qty} onChange={setQty} max={max} />}
            <AddToCartButton product={p} quantity={qty} className="h-11 flex-1 px-6 text-base sm:flex-none" />
          </div>
          <p className="mt-4 text-sm text-muted">{t('product.noPayment')}</p>
          {p.description && (
            <div className="mt-8 border-t border-line pt-6">
              <h2 className="mb-2 text-lg font-semibold">{t('product.description')}</h2>
              <p className="whitespace-pre-line text-body">{p.description}</p>
            </div>
          )}
        </div>
      </div>

      {related.data?.length > 0 && (
        <Reveal className="mt-16">
          <h2 className="mb-5 text-[22px] font-bold">{t('product.related')}</h2>
          <ProductGrid products={related.data} />
        </Reveal>
      )}

      {/* Mobile sticky bar */}
      <div className="pb-safe fixed inset-x-0 bottom-16 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <span className="tabular text-lg font-bold">{formatLKR(p.price)}</span>
          {!out && <QuantitySelector size="sm" value={qty} onChange={setQty} max={max} />}
          <AddToCartButton product={p} quantity={qty} className="ml-auto flex-1" />
        </div>
      </div>
    </PageTransition>
  )
}
