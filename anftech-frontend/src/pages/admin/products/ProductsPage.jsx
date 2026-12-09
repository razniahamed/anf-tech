import { Link, useNavigate } from 'react-router'
import { Boxes, EyeOff, Package, Plus, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AvailabilityBadge, Badge, Button, EmptyState, ErrorState, IconButton, PageHeader, Pagination, Placeholder, Select, useConfirm } from '../../../components/ui'
import { DataTable, StockAdjustModal, TableSearch } from '../../../components/admin'
import { useToast } from '../../../context/AppProviders'
import { useApi, useDocumentTitle, useQueryParams } from '../../../hooks'
import { adminProductService, taxonomyService } from '../../../services/admin/adminService'
import { paths } from '../../../routes/paths'
import { cx, formatLKR } from '../../../utils'

export default function ProductsPage() {
  useDocumentTitle('Products')
  const navigate = useNavigate()
  const toast = useToast()
  const [confirm, dialog] = useConfirm()
  const [q, setQ] = useQueryParams()
  const [stockFor, setStockFor] = useState(null)
  const page = Number(q.page || 0)
  const langs = useApi(() => taxonomyService.list('languages'), [])
  const grades = useApi(() => taxonomyService.list('grades'), [])
  const types = useApi(() => taxonomyService.list('product-types'), [])
  const { data, loading, error, reload, setData } = useApi(() => adminProductService.list({ ...q, page, size: 20 }), [JSON.stringify(q)])

  const patchRow = (id, patch) => setData((d) => ({ ...d, content: d.content.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
  const toggleActive = async (r) => {
    if (r.active && !(await confirm({ title: 'Hide from website?', message: `“${r.name}” will be hidden from customers. Past orders are kept.`, confirmLabel: 'Hide' }))) return
    try { await adminProductService.setActive(r.id, !r.active); patchRow(r.id, { active: !r.active }); toast.success(r.active ? 'Hidden from website' : 'Shown on website') } catch (e) { toast.error(e) }
  }
  const toggleFeatured = async (r) => {
    try { await adminProductService.setFeatured(r.id, !r.featured); patchRow(r.id, { featured: !r.featured }) } catch (e) { toast.error(e) }
  }
  const remove = async (r) => {
    if (!(await confirm({ title: 'Delete product?', message: `“${r.name}” will be removed from the website and from customers' carts. Past orders are kept.`, danger: true, confirmLabel: 'Delete' }))) return
    try { await adminProductService.remove(r.id); toast.success('Product deleted'); reload() } catch (e) { toast.error(e) }
  }

  return (
    <div>
      <PageHeader title="Products" subtitle={data ? `${data.totalElements} product(s)` : ' '}
        actions={<Button as={Link} to={paths.admin.newProduct} icon={Plus}>Add product</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TableSearch value={q.q} onChange={(v) => setQ({ q: v })} placeholder="Search products" />
        <Select aria-label="Medium" value={q.languageId || ''} onChange={(e) => setQ({ languageId: e.target.value })} placeholder="All mediums" className="w-40">
          {(langs.data || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </Select>
        <Select aria-label="Grade" value={q.gradeId || ''} onChange={(e) => setQ({ gradeId: e.target.value })} placeholder="All grades" className="w-36">
          {(grades.data || []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
        <Select aria-label="Type" value={q.typeId || ''} onChange={(e) => setQ({ typeId: e.target.value })} placeholder="All types" className="w-40">
          {(types.data || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
        <Select aria-label="Stock" value={q.stockStatus || ''} onChange={(e) => setQ({ stockStatus: e.target.value })} placeholder="Any stock" className="w-36">
          <option value="IN">In stock</option><option value="LOW">Low stock</option><option value="OUT">Out of stock</option>
        </Select>
        <Select aria-label="Visibility" value={q.active || ''} onChange={(e) => setQ({ active: e.target.value })} placeholder="Visible & hidden" className="w-40">
          <option value="true">Visible</option><option value="false">Hidden</option>
        </Select>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : (
        <DataTable loading={loading} rows={data?.content} onRowClick={(r) => navigate(paths.admin.product(r.id))}
          empty={<EmptyState icon={Package} title="No products found" action={<Button as={Link} to={paths.admin.newProduct} icon={Plus}>Add product</Button>} />}
          columns={[
            { key: 'name', header: 'Product', render: (r) => (
              <span className="flex items-center gap-3 text-left">
                <span className="h-12 w-9 shrink-0 overflow-hidden rounded bg-mist">{r.coverImageUrl ? <img src={r.coverImageUrl} alt="" className="h-full w-full object-cover" /> : <Placeholder className="[&_svg]:size-5" />}</span>
                <span className="min-w-0"><b className="line-clamp-2">{r.name}</b><span className="text-xs text-muted">{r.typeName} · {r.languageName} · {r.gradeName} · {r.subjectName}{r.termName ? ` · ${r.termName}` : ''}</span></span>
              </span>) },
            { key: 'price', header: 'Price', render: (r) => <span className="tabular">{formatLKR(r.price)}</span> },
            { key: 'stock', header: 'Stock', render: (r) => (
              <button onClick={(e) => { e.stopPropagation(); setStockFor(r) }} className="flex flex-col items-end hover:underline md:items-start">
                <span className="tabular font-semibold">{r.stockQuantity}</span><AvailabilityBadge availability={r.stockStatus} />
              </button>) },
            { key: 'active', header: 'Website', render: (r) => <Badge className={r.active ? 'bg-green-50 text-success' : 'bg-gray-100 text-muted'}>{r.active ? 'Visible' : 'Hidden'}</Badge> },
            { key: 'a', header: '', className: 'md:text-right', render: (r) => (
              <span className="inline-flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                <IconButton label={r.featured ? 'Remove from featured' : 'Feature on homepage'} icon={Star} onClick={() => toggleFeatured(r)}
                  className={cx(r.featured && 'text-warning [&_svg]:fill-current')} />
                <IconButton label="Update stock" icon={Boxes} onClick={() => setStockFor(r)} />
                <IconButton label={r.active ? 'Hide from website' : 'Show on website'} icon={EyeOff} onClick={() => toggleActive(r)} />
                <IconButton label="Delete" icon={Trash2} className="hover:text-danger" onClick={() => remove(r)} />
              </span>) },
          ]} />
      )}
      {data && <Pagination className="mt-6" page={page} totalPages={data.totalPages} onChange={(p) => setQ({ page: p || null }, { keepPage: true })} />}
      <StockAdjustModal open={!!stockFor} product={stockFor} onClose={() => setStockFor(null)}
        onDone={(r) => patchRow(stockFor.id, { stockQuantity: r.stockQuantity, stockStatus: r.status })} />
      {dialog}
    </div>
  )
}
