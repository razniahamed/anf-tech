import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, MessageCircle } from 'lucide-react'
import { Button, Checkbox, EmptyState, ErrorState, PageHeaderBand, Select } from '../../../components/ui'
import { Breadcrumbs, BrowseStepper, ProductGrid } from '../../../components/catalog'
import { PageTransition } from '../../../components/motion'
import { useApi, useDocumentTitle, useQueryParams } from '../../../hooks'
import { useSettings } from '../../../context/AppProviders'
import { catalogService } from '../../../services/shopService'
import { paths } from '../../../routes/paths'
import { cx, whatsappHref } from '../../../utils'
import { duration } from '../../../utils/motion'
import { useI18n } from '../../../i18n'

function UnitSection({ id, title, products }) {
  const [open, setOpen] = useState(true)
  const { t } = useI18n()
  return (
    <section id={id} className="scroll-mt-40 rounded-3xl bg-surface ring-1 ring-line">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-7">
        <span className="font-display text-lg font-bold sm:text-xl">{title}</span>
        <span className="flex items-center gap-3 text-sm text-muted">
          <span className={cx('rounded-full px-2.5 py-0.5 text-xs font-semibold', products.length ? 'bg-brand-50 text-brand' : 'bg-mist text-muted')}>
            {products.length === 0 ? t('common.comingSoon') : t('common.items', { count: products.length })}
          </span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: duration.base }}
            className="flex size-8 items-center justify-center rounded-full bg-mist text-ink"><ChevronDown className="size-4" /></motion.span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: duration.base }} className="overflow-hidden">
            <div className="px-5 pb-7 sm:px-7">
              {products.length ? <ProductGrid products={products} />
                : <p className="rounded-2xl bg-mist p-5 text-sm text-muted">{t('materials.unitComingSoon')}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default function MaterialsPage() {
  const { language, grade, subject, term } = useParams()
  const [q, setQ] = useQueryParams()
  const settings = useSettings()
  const { t } = useI18n()
  const types = useApi(() => catalogService.productTypes(), [])
  const { data, loading, error, reload } = useApi(
    () => catalogService.materials({ language, grade, subject, term, type: q.type, inStock: q.inStock, sort: q.sort }),
    [language, grade, subject, term, q.type, q.inStock, q.sort],
  )
  const bc = data?.breadcrumb
  const title = bc ? `${bc.grade.name} ${bc.subject.name} – ${bc.term.name}` : t('materials.title')
  useDocumentTitle(title)

  const groups = data ? [
    ...data.units.map((u) => ({ id: `unit-${u.unitNumber}`, title: `${t('common.unit', { n: String(u.unitNumber).padStart(2, '0') })}${u.title && !/^unit\s*\d+$/i.test(u.title) ? ` – ${u.title}` : ''}`, products: u.products })),
    ...(data.otherMaterials.length ? [{ id: 'other', title: data.units.length ? t('materials.otherMaterials') : t('materials.title'), products: data.otherMaterials }] : []),
  ] : []

  return (
    <>
    <PageHeaderBand>
      <Breadcrumbs items={[
        { label: t('common.home'), to: '/' }, { label: t('common.browse'), to: '/browse' },
        { label: bc?.language.name || language, to: paths.browse(language) },
        { label: bc?.grade.name || grade, to: paths.browse(language, grade) },
        { label: bc?.subject.name || subject, to: paths.browse(language, grade, subject) },
        { label: bc?.term.name || term },
      ]} />
      {bc && <p className="eyebrow">{bc.language.name}</p>}
      <h1 className="mt-2 text-[28px] font-extrabold tracking-tight sm:text-[40px]">{title}</h1>
      {bc?.subject.localName && <p lang={language === 'tamil' ? 'ta' : language === 'sinhala' ? 'si' : undefined} className="mt-2 text-[15px] text-body">{bc.subject.localName}</p>}
    </PageHeaderBand>
    <PageTransition className="container-page pt-8">
      <BrowseStepper current={4} links={[paths.browse(), paths.browse(language), paths.browse(language, grade), paths.browse(language, grade, subject)]} />

      {/* Filters */}
      <div className="sticky top-16 z-20 -mx-4 flex flex-wrap items-center gap-3 border-b border-line/70 bg-mist/90 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border-0 sm:bg-white/85 sm:px-3 sm:shadow-card sm:ring-1 sm:ring-line lg:top-[72px]">
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {[{ slug: '', name: t('materials.all') }, ...(types.data || [])].map((type) => {
            const active = (q.type || '') === type.slug
            return (
              <button key={type.slug} onClick={() => setQ({ type: type.slug })} aria-pressed={active}
                className={cx('relative h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors duration-200', active ? 'text-white' : 'text-body hover:text-ink')}>
                {active && <motion.span layoutId="type-pill" className="absolute inset-0 rounded-full bg-brand shadow-lift" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                <span className="relative">{type.name}</span>
              </button>
            )
          })}
        </div>
        <div className="flex w-full items-center justify-between gap-3 sm:ml-auto sm:w-auto sm:justify-end">
          <Checkbox label={t('common.inStockOnly')} checked={q.inStock === 'true'} onChange={(e) => setQ({ inStock: e.target.checked ? 'true' : null })} />
          <Select aria-label={t('common.sort')} value={q.sort || 'newest'} onChange={(e) => setQ({ sort: e.target.value === 'newest' ? null : e.target.value })} className="w-44">
            <option value="newest">{t('common.sortNewest')}</option><option value="price_asc">{t('common.sortPriceAsc')}</option>
            <option value="price_desc">{t('common.sortPriceDesc')}</option><option value="name">{t('common.sortName')}</option>
          </Select>
        </div>
      </div>

      {groups.length > 1 && (
        <nav className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1" aria-label={t('materials.units')}>
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink ring-1 ring-line transition hover:text-brand hover:ring-brand-200">
              {g.title.split(' – ')[0]}
            </a>
          ))}
        </nav>
      )}

      <div className="mt-6 space-y-5">
        {error ? <ErrorState error={error} onRetry={reload} />
          : loading ? <ProductGrid loading count={4} />
          : data.totalProducts === 0 && !groups.some((g) => g.products.length) ? (
            <EmptyState title={t('materials.emptyTitle')}
              message={t('materials.emptyText')}
              action={<div className="flex flex-wrap justify-center gap-2">
                <Button as={Link} to={paths.browse(language, grade, subject)} variant="secondary">{t('materials.tryAnotherTerm')}</Button>
                {settings['contact.whatsapp_number'] && (
                  <Button as="a" href={whatsappHref(settings['contact.whatsapp_number'])} target="_blank" rel="noopener noreferrer" variant="whatsapp" icon={MessageCircle}>{t('materials.askWhatsapp')}</Button>
                )}
              </div>} />
          )
          : groups.map((g) => <UnitSection key={g.id} {...g} />)}
      </div>
    </PageTransition>
    </>
  )
}
