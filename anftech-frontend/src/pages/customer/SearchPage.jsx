import { useEffect, useState } from 'react'
import { SearchX, SlidersHorizontal } from 'lucide-react'
import { Button, Checkbox, Drawer, EmptyState, ErrorState, Input, Pagination, Select } from '../../components/ui'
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

  return (
    <PageTransition className="container-page py-8">
      <h1 className="text-[28px] font-bold">{q.q ? t('search.resultsFor', { q: q.q }) : t('search.title')}</h1>
      <SearchBar className="mt-4 max-w-xl md:hidden" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-xl bg-white p-5 ring-1 ring-line">
            <h2 className="mb-4 text-base font-semibold">{t('search.filters')}</h2>
            {filters}
            {activeFilters > 0 && <Button variant="ghost" size="sm" className="mt-4 w-full" onClick={() => setQ({ language: null, grade: null, type: null, subject: null, inStock: null, minPrice: null, maxPrice: null, featured: null })}>{t('search.clearFilters')}</Button>}
          </div>
        </aside>
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted">{data ? t('common.items', { count: data.totalElements }) : ' '}</p>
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
              <EmptyState icon={SearchX} title={t('search.noResultsTitle')}
                message={t('search.noResultsText')} />
            ) : <ProductGrid loading={loading} products={data?.content || []} />}
          {data && <Pagination className="mt-8" page={page} totalPages={data.totalPages} onChange={(p) => { setQ({ page: p || null }, { keepPage: true }); window.scrollTo(0, 0) }} />}
        </div>
      </div>
      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title={t('search.filters')} side="right">
        <div className="p-5">{filters}<Button className="mt-6 w-full" onClick={() => setFiltersOpen(false)}>{t('search.showResults')}</Button></div>
      </Drawer>
    </PageTransition>
  )
}
