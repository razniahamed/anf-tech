import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, MessageCircle } from 'lucide-react'
import { Button, Checkbox, EmptyState, ErrorState, Select } from '../../../components/ui'
import { Breadcrumbs, BrowseStepper, ProductGrid } from '../../../components/catalog'
import { PageTransition } from '../../../components/motion'
import { useApi, useDocumentTitle, useQueryParams } from '../../../hooks'
import { useSettings } from '../../../context/AppProviders'
import { catalogService } from '../../../services/shopService'
import { paths } from '../../../routes/paths'
import { cx } from '../../../utils'
import { duration } from '../../../utils/motion'
import { useI18n } from '../../../i18n'

function UnitSection({ id, title, products }) {
  const [open, setOpen] = useState(true)
  const { t } = useI18n()
  return (
    <section id={id} className="scroll-mt-28 rounded-xl bg-white ring-1 ring-line">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left sm:px-5">
        <span className="font-display text-lg font-semibold">{title}</span>
        <span className="flex items-center gap-3 text-sm text-muted">
          {products.length === 0 ? t('common.comingSoon') : t('common.items', { count: products.length })}
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: duration.base }}><ChevronDown className="size-5" /></motion.span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: duration.base }} className="overflow-hidden">
            <div className="px-4 pb-5 sm:px-5">
              {products.length ? <ProductGrid products={products} />
                : <p className="rounded-lg bg-mist p-4 text-sm text-muted">{t('materials.unitComingSoon')}</p>}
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
    <PageTransition className="container-page py-8">
      <Breadcrumbs items={[
        { label: t('common.home'), to: '/' }, { label: t('common.browse'), to: '/browse' },
        { label: bc?.language.name || language, to: paths.browse(language) },
        { label: bc?.grade.name || grade, to: paths.browse(language, grade) },
        { label: bc?.subject.name || subject, to: paths.browse(language, grade, subject) },
        { label: bc?.term.name || term },
      ]} />
      <BrowseStepper current={4} links={[paths.browse(), paths.browse(language), paths.browse(language, grade), paths.browse(language, grade, subject)]} />
      <h1 className="text-[26px] font-bold sm:text-[34px]">
        {title} {bc && <span className="block text-base font-medium text-muted sm:inline sm:text-lg">({bc.language.name})</span>}
      </h1>
      {bc?.subject.localName && <p lang={language === 'tamil' ? 'ta' : language === 'sinhala' ? 'si' : undefined} className="mt-1 text-body">{bc.subject.localName}</p>}

      {/* Filters */}
      <div className="sticky top-[64px] md:top-[68px] lg:top-[72px] z-20 -mx-4 mt-6 flex flex-wrap items-center gap-2 bg-mist/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:px-0">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[{ slug: '', name: t('materials.all') }, ...(types.data || [])].map((type) => (
            <button key={type.slug} onClick={() => setQ({ type: type.slug })}
              className={cx('h-9 shrink-0 rounded-full px-4 text-sm font-medium ring-1 transition',
                (q.type || '') === type.slug ? 'bg-brand text-white ring-brand' : 'bg-white text-body ring-line hover:ring-brand-bright')}>
              {type.name}
            </button>
          ))}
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
        <nav className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label={t('materials.units')}>
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-line hover:ring-brand-bright">
              {g.title.split(' – ')[0]}
            </a>
          ))}
        </nav>
      )}

      <div className="mt-6 space-y-4">
        {error ? <ErrorState error={error} onRetry={reload} />
          : loading ? <ProductGrid loading count={4} />
          : data.totalProducts === 0 && !groups.some((g) => g.products.length) ? (
            <EmptyState title={t('materials.emptyTitle')}
              message={t('materials.emptyText')}
              action={<div className="flex flex-wrap justify-center gap-2">
                <Button as={Link} to={paths.browse(language, grade, subject)} variant="secondary">{t('materials.tryAnotherTerm')}</Button>
                {settings['contact.whatsapp_number'] && (
                  <Button as="a" href={`https://wa.me/${settings['contact.whatsapp_number']}`} target="_blank" rel="noopener noreferrer" icon={MessageCircle}>{t('materials.askWhatsapp')}</Button>
                )}
              </div>} />
          )
          : groups.map((g) => <UnitSection key={g.id} {...g} />)}
      </div>
    </PageTransition>
  )
}
