import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { BookX, Maximize2, MessageCircle, Truck } from 'lucide-react'
import { AvailabilityBadge, Badge, Button, EmptyState, ErrorState, Modal, PageHeaderBand, Skeleton } from '../../components/ui'
import { BookCover, Breadcrumbs, ProductGrid, WhatsAppEnquiryButton } from '../../components/catalog'
import { PageTransition, Reveal, Tilt } from '../../components/motion'
import { useApi, useDocumentTitle } from '../../hooks'
import { productService } from '../../services/shopService'
import { paths } from '../../routes/paths'
import { cx, formatLKR } from '../../utils'
import { ease } from '../../utils/motion'
import { useI18n } from '../../i18n'

function Gallery({ p }) {
  const images = p.images || []
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState(false)
  const { t } = useI18n()
  const img = images[active]
  return (
    <div>
      <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-b from-[#eef1f7] to-[#e2e7f1] dark:from-navy-800 dark:to-navy px-[16%] py-[12%] ring-1 ring-line/60">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div className="absolute bottom-[7%] left-1/2 h-8 w-[60%] -translate-x-1/2 rounded-[100%] bg-navy/25 blur-xl" aria-hidden />
        <Tilt className="relative">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={img?.url || 'cover'} className="aspect-[3/4] overflow-hidden rounded-lg shadow-float ring-1 ring-black/5"
              initial={{ opacity: 0, scale: 0.97, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.45, ease: ease.out }}>
              {img
                ? <img src={img.url} alt={img.altText || p.name} className="h-full w-full bg-surface object-contain" />
                : <BookCover title={p.name} subject={p.subject?.name} grade={p.grade?.name} medium={p.language?.name} type={p.type?.name}
                    detail={[p.term?.name, p.unit && t('common.unit', { n: String(p.unit.unitNumber).padStart(2, '0') })].filter(Boolean).join(' · ')} alt={p.name} />}
            </motion.div>
          </AnimatePresence>
        </Tilt>
        {img && (
          <button onClick={() => setZoom(true)} aria-label={t('product.enlarge')}
            className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-surface/90 text-ink shadow-card ring-1 ring-line backdrop-blur transition hover:bg-surface">
            <Maximize2 className="size-4" />
          </button>
        )}
      </div>
      {images.length > 1 && (
        <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto">
          {images.map((im, i) => (
            <button key={im.id} onClick={() => setActive(i)} aria-label={t('product.showImage', { n: i + 1 })} aria-pressed={i === active}
              className={cx('h-20 w-16 shrink-0 overflow-hidden rounded-xl ring-2 transition', i === active ? 'ring-brand-bright' : 'opacity-60 ring-transparent hover:opacity-100')}>
              <img src={im.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <Modal open={zoom} onClose={() => setZoom(false)} title={p.name} size="lg">
        {img && <img src={img.url} alt={img.altText || p.name} className="mx-auto max-h-[75vh] object-contain" />}
      </Modal>
    </div>
  )
}

export default function ProductDetailsPage() {
  const { slug } = useParams()
  const { data: p, loading, error, reload } = useApi(() => productService.get(slug), [slug])
  const related = useApi(() => productService.related(slug), [slug])
  const { t } = useI18n()
  useDocumentTitle(p?.name)

  if (error?.status === 404) {
    return <EmptyState icon={BookX} className="py-24" title={t('product.unavailableTitle')}
      message={t('product.unavailableText')} action={<Button as={Link} to="/browse">{t('common.browseMaterials')}</Button>} />
  }
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading) {
    return (
      <div className="container-page grid gap-10 py-10 lg:grid-cols-2">
        <Skeleton className="aspect-[4/5] rounded-[32px]" />
        <div className="space-y-4 pt-4"><Skeleton className="h-6 w-28" /><Skeleton className="h-12" /><Skeleton className="h-6 w-48" /><Skeleton className="h-48 rounded-3xl" /></div>
      </div>
    )
  }

  const unitLabel = p.unit && `${t('common.unit', { n: String(p.unit.unitNumber).padStart(2, '0') })}${p.unit.title && !/^unit\s*\d+$/i.test(p.unit.title) ? ` – ${p.unit.title}` : ''}`
  const path = [p.language.name, p.grade.name, p.subject.name, p.term?.name].filter(Boolean)
  const specs = [
    [t('search.type'), p.type?.name],
    [t('common.medium'), p.language?.name],
    [t('common.grade'), p.grade?.name],
    [t('product.subject'), [p.subject?.name, p.subject?.localName].filter(Boolean).join(' · ')],
    [t('product.term'), p.term?.name],
    [t('product.unitLabel'), unitLabel],
    [t('product.author'), p.author],
    [t('product.publisher'), p.publisher],
  ].filter(([, v]) => v)

  return (
    <>
      <PageHeaderBand className="[&>div:last-child]:pb-2 sm:[&>div:last-child]:pb-3">
        <Breadcrumbs className="mb-0" items={[
          { label: t('common.home'), to: '/' },
          { label: p.language.name, to: paths.browse(p.language.slug) },
          { label: p.grade.name, to: paths.browse(p.language.slug, p.grade.slug) },
          { label: p.subject.name, to: paths.browse(p.language.slug, p.grade.slug, p.subject.slug) },
          ...(p.term ? [{ label: p.term.name, to: paths.browse(p.language.slug, p.grade.slug, p.subject.slug, p.term.slug) }] : []),
          { label: p.name },
        ]} />
      </PageHeaderBand>
      <PageTransition className="container-page pb-28 pt-8 md:pb-8 lg:pt-12">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
          <div className="lg:sticky lg:top-28"><Gallery p={p} /></div>
          <div>
            <Badge className="bg-brand-50 text-brand ring-1 ring-brand-100">{p.type.name}</Badge>
            <h1 className="mt-4 text-balance text-[28px] font-extrabold leading-[1.15] tracking-tight sm:text-[38px]">{p.name}</h1>
            {(p.author || p.publisher) && <p className="mt-3 text-[15px] text-muted">{[p.author && t('product.by', { author: p.author }), p.publisher].filter(Boolean).join(' · ')}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              {path.map((x) => <span key={x} className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-body ring-1 ring-line">{x}</span>)}
            </div>
            {p.shortDescription && <p className="mt-6 text-pretty text-base leading-relaxed text-body sm:text-[17px]">{p.shortDescription}</p>}

            {/* Price + WhatsApp enquiry (no cart or online checkout) */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: ease.out, delay: 0.15 }}
              className="mt-8 rounded-3xl bg-surface p-6 shadow-card ring-1 ring-line sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{t('product.price')}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="tabular font-display text-[34px] font-extrabold leading-none tracking-tight text-ink sm:text-[40px]">{formatLKR(p.price)}</span>
                <AvailabilityBadge availability={p.availability} quantity={p.stockQuantity} className="rounded-full bg-mist px-3 py-1 text-sm" />
              </div>
              <WhatsAppEnquiryButton product={p} size="xl" className="mt-6 hidden w-full rounded-full md:inline-flex" />
              <p className="mt-4 text-sm leading-relaxed text-muted">{t('product.whatsappHint')}</p>
              <ul className="mt-5 grid gap-3 border-t border-line pt-5 text-sm font-medium text-body sm:grid-cols-2">
                <li className="flex items-center gap-2.5"><span className="flex size-8 items-center justify-center rounded-xl bg-[#e9f8ef] text-[#178f47] dark:bg-[#1fa855]/15 dark:text-[#5ee08f]"><MessageCircle className="size-4" /></span>{t('product.trustReply')}</li>
                <li className="flex items-center gap-2.5"><span className="flex size-8 items-center justify-center rounded-xl bg-brand-50 text-brand"><Truck className="size-4" /></span>{t('product.trustDelivery')}</li>
              </ul>
            </motion.div>

            {/* details */}
            <div className="mt-10">
              <h2 className="text-lg font-bold">{t('product.details')}</h2>
              <dl className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                {specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-5 py-3.5 text-sm">
                    <dt className="text-muted">{k}</dt>
                    <dd className="font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            {p.description && (
              <div className="mt-10">
                <h2 className="text-lg font-bold">{t('product.description')}</h2>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-body">{p.description}</p>
              </div>
            )}
          </div>
        </div>

        {related.data?.length > 0 && (
          <Reveal className="mt-24">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{p.subject.name} · {p.grade.name}</p>
                <h2 className="mt-2 text-[26px] font-bold sm:text-[32px]">{t('product.related')}</h2>
              </div>
            </div>
            <ProductGrid products={related.data} />
          </Reveal>
        )}

        {/* Mobile sticky bar */}
        <div className="pb-safe fixed inset-x-0 bottom-16 z-30 border-t border-line/80 bg-surface/90 px-4 py-3 backdrop-blur-xl md:hidden">
          <div className="flex items-center gap-3">
            <span className="tabular font-display text-lg font-extrabold">{formatLKR(p.price)}</span>
            <WhatsAppEnquiryButton product={p} size="md" className="ml-auto flex-1 rounded-full" />
          </div>
        </div>
      </PageTransition>
    </>
  )
}
