import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { SearchX, SlidersHorizontal, X } from 'lucide-react'
import { Button, Checkbox, Drawer, EmptyState, ErrorState, Input, PageHeaderBand, Pagination, Select } from '../../components/ui'
import { ProductGrid, SearchBar } from '../../components/catalog'
import { PageTransition } from '../../components/motion'
import { useApi, useDebounce, useDocumentTitle, useQueryParams } from '../../hooks'
import { catalogService, productService } from '../../services/shopService'
import { useI18n } from '../../i18n'

function Filters({ q, setQ, languages, grades, types }) {
  const [min, setMin] = useState(q.minPrice || '')
  const [max, setMax] = useState(q.maxPrice || '')
  const dMin = useDebounce(min, 500)
  const dMax = useDebounce(max, 500)
  const { t } = useI18n()
  useEffect(() => {
    if ((q.minPrice || '') !== dMin || (q.maxPrice || '') !== dMax) setQ({ minPrice: dMin, maxPrice: dMax })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dMin, dMax])
  // keep the inputs in step when the price chip / "Clear filters" resets the URL
  useEffect(() => { setMin(q.minPrice || ''); setMax(q.maxPrice || '') }, [q.minPrice, q.maxPrice])
  return (
    <div className="space-y-4">
      <Select label={t('common.medium')} value={q.language || ''} onChange={(e) => setQ({ language: e.target.value, grade: null })} placeholder={t('search.allMediums')}>
        {languages.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
      </Select>
      <Select label={t('common.grade')} value={q.grade || ''} onChange={(e) => setQ({ grade: e.target.value })} placeholder={t('search.allGrades')}>
        {grades.map((g) => <option key={g.slug} value={g.slug}>{g.name}</option>)}
      </Select>
      <Select label={t('search.type')} value={q.type || ''} onChange={(e) => setQ({ type: e.target.value })} placeholder={t('search.allTypes')}>
        {types.map((type) => <option key={type.slug} value={type.slug}>{type.name}</option>)}
      </Select>
      <div className="grid grid-cols-2 gap-2">
        <Input label={t('search.minPrice')} inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ''))} placeholder="Rs." />
        <Input label={t('search.maxPrice')} inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ''))} placeholder="Rs." />
      </div>
      <Checkbox label={t('common.inStockOnly')} checked={q.inStock === 'true'} onChange={(e) => setQ({ inStock: e.target.checked ? 'true' : null })} />
    </div>
  )
}

export default function SearchPage() {
  const [q, setQ] = useQueryParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const { t } = useI18n()
  useDocumentTitle(q.q ? t('search.docTitleQuery', { q: q.q }) : t('search.docTitle'))
  const languages = useApi(() => catalogService.languages(), [])
  const grades = useApi(() => catalogService.grades(q.language), [q.language])
  const types = useApi(() => catalogService.productTypes(), [])
  const page = Number(q.page || 0)
  const key = JSON.stringify(q)
  const { data, loading, error, reload } = useApi(() => productService.search({ ...q, page, size: 20 }), [key])

  const filters = <Filters q={q} setQ={setQ} languages={languages.data || []} grades={grades.data || []} types={types.data || []} />
  const activeFilters = ['language', 'grade', 'type', 'subject', 'inStock', 'minPrice', 'maxPrice', 'featured'].filter((k) => q[k]).length
  const clearAll = () => setQ({ language: null, grade: null, type: null, subject: null, inStock: null, minPrice: null, maxPrice: null, featured: null })

  // removable chips for the active filters
  const nameOf = (list, slug) => list.data?.find((x) => x.slug === slug)?.name || slug
  const chips = [
    q.language && { key: 'language', label: nameOf(languages, q.language), clear: { language: null, grade: null } },
    q.grade && { key: 'grade', label: nameOf(grades, q.grade), clear: { grade: null } },
    q.type && { key: 'type', label: nameOf(types, q.type), clear: { type: null } },
    q.inStock && { key: 'inStock', label: t('common.inStockOnly'), clear: { inStock: null } },
    (q.minPrice || q.maxPrice) && { key: 'price', label: `Rs. ${q.minPrice || 0} – ${q.maxPrice || '∞'}`, clear: { minPrice: null, maxPrice: null } },
  ].filter(Boolean)

  return (
    <>
      <PageHeaderBand>
        <p className="eyebrow">{t('nav.search')}</p>
        <h1 className="mt-2 text-[28px] font-extrabold tracking-tight sm:text-[40px]">{q.q ? t('search.resultsFor', { q: q.q }) : t('search.title')}</h1>
        <p className="mt-2 max-w-xl text-[15px] text-body">{t('search.subtitle')}</p>
        <SearchBar size="lg" className="mt-6 max-w-2xl" />
      </PageHeaderBand>
      <PageTransition className="container-page pt-8">
        <div className="grid gap-8 lg:grid-cols-[260px_1fr] xl:gap-10">
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-3xl bg-surface p-6 ring-1 ring-line">
              <div className="mb-5 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold"><SlidersHorizontal className="size-4 text-brand" aria-hidden />{t('search.filters')}</h2>
                {activeFilters > 0 && <button className="text-xs font-semibold text-brand hover:underline" onClick={clearAll}>{t('search.clearFilters')}</button>}
              </div>
              {filters}
            </div>
          </aside>
          <div>
            <AnimatePresence initial={false}>
              {chips.length > 0 && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="mb-4 flex flex-wrap gap-2">
                    <AnimatePresence initial={false} mode="popLayout">
                      {chips.map((c) => (
                        <motion.button key={c.key} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                          onClick={() => setQ(c.clear)} aria-label={`${c.label} ×`}
                          className="flex h-8 items-center gap-1.5 rounded-full bg-brand-50 pl-3 pr-2 text-xs font-semibold text-brand ring-1 ring-brand-100 transition hover:bg-brand-100">
                          {c.label}<X className="size-3.5" aria-hidden />
                        </motion.button>
                      ))}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="mb-6 flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-muted">{data ? t('common.items', { count: data.totalElements }) : ' '}</p>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" icon={SlidersHorizontal} className="lg:hidden" onClick={() => setFiltersOpen(true)}>
                  {activeFilters ? t('search.filtersCount', { count: activeFilters }) : t('search.filters')}
                </Button>
                <Select aria-label={t('common.sort')} value={q.sort || 'newest'} className="w-44" onChange={(e) => setQ({ sort: e.target.value === 'newest' ? null : e.target.value })}>
                  <option value="newest">{t('common.sortNewest')}</option><option value="price_asc">{t('common.sortPriceAsc')}</option>
                  <option value="price_desc">{t('common.sortPriceDesc')}</option><option value="name">{t('common.sortName')}</option>
                </Select>
              </div>
            </div>
            {error ? <ErrorState error={error} onRetry={reload} />
              : !loading && data.content.length === 0 ? (
                <EmptyState icon={SearchX} title={t('search.noResultsTitle')} message={t('search.noResultsText')}
                  action={activeFilters > 0 ? <Button variant="secondary" onClick={clearAll}>{t('search.clearFilters')}</Button> : null} />
              ) : <ProductGrid loading={loading} products={data?.content || []} />}
            {data && <Pagination className="mt-10" page={page} totalPages={data.totalPages} onChange={(p) => { setQ({ page: p || null }, { keepPage: true }); window.scrollTo(0, 0) }} />}
          </div>
        </div>
        <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title={t('search.filters')} side="right">
          <div className="p-5">
            {filters}
            {activeFilters > 0 && <Button variant="ghost" className="mt-4 w-full" onClick={clearAll}>{t('search.clearFilters')}</Button>}
            <Button className="mt-3 w-full" onClick={() => setFiltersOpen(false)}>{t('search.showResults')}</Button>
          </div>
        </Drawer>
      </PageTransition>
    </>
  )
}
