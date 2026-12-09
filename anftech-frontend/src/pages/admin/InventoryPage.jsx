import { useState } from 'react'
import { Boxes } from 'lucide-react'
import { AvailabilityBadge, Button, EmptyState, ErrorState, PageHeader, Pagination, Select } from '../../components/ui'
import { DataTable, StockAdjustModal, TableSearch } from '../../components/admin'
import { useToast } from '../../context/AppProviders'
import { useApi, useDocumentTitle, useQueryParams } from '../../hooks'
import { inventoryService, taxonomyService } from '../../services/admin/adminService'
import { formatDateTime } from '../../utils'

function ThresholdCell({ row, onSaved }) {
  const toast = useToast()
  const [v, setV] = useState(String(row.lowStockThreshold))
  const save = async () => {
    const n = Number(v)
    if (Number.isNaN(n) || n === row.lowStockThreshold) return setV(String(row.lowStockThreshold))
    try { const r = await inventoryService.threshold(row.productId, n); onSaved({ lowStockThreshold: n, status: r.status }); toast.success('Alert level saved') }
    catch (e) { toast.error(e); setV(String(row.lowStockThreshold)) }
  }
  return (
    <input aria-label="Low-stock alert level" value={v} inputMode="numeric" onClick={(e) => e.stopPropagation()}
      onChange={(e) => setV(e.target.value.replace(/\D/g, ''))} onBlur={save} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className="tabular h-9 w-16 rounded-lg border border-line px-2 text-center focus:border-brand-bright focus:outline-none" />
  )
}

export default function InventoryPage() {
  useDocumentTitle('Inventory')
  const [q, setQ] = useQueryParams()
  const page = Number(q.page || 0)
  const [adjust, setAdjust] = useState(null)
  const [flash, setFlash] = useState(null)
  const langs = useApi(() => taxonomyService.list('languages'), [])
  const { data, loading, error, reload, setData } = useApi(() => inventoryService.list({ ...q, page, size: 25 }), [JSON.stringify(q)])
  const patch = (id, p) => setData((d) => ({ ...d, content: d.content.map((r) => (r.productId === id ? { ...r, ...p } : r)) }))

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Stock only changes through restocks, corrections and confirmed orders, so every change has a history." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TableSearch value={q.q} onChange={(v) => setQ({ q: v })} placeholder="Search products" />
        <Select aria-label="Stock status" value={q.stockStatus || ''} onChange={(e) => setQ({ stockStatus: e.target.value })} placeholder="All stock levels" className="w-44">
          <option value="LOW">Low stock</option><option value="OUT">Out of stock</option><option value="IN">In stock</option>
        </Select>
        <Select aria-label="Medium" value={q.languageId || ''} onChange={(e) => setQ({ languageId: e.target.value })} placeholder="All mediums" className="w-40">
          {(langs.data || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </Select>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : (
        <DataTable loading={loading} rows={data?.content} rowKey="productId" highlight={flash}
          empty={<EmptyState icon={Boxes} title="No products match" />}
          columns={[
            { key: 'name', header: 'Product', render: (r) => <span><b className="line-clamp-2">{r.name}</b><span className="text-xs text-muted">{r.typeName} · {r.languageName} · {r.gradeName} · {r.subjectName}</span></span> },
            { key: 'stockQuantity', header: 'Stock', render: (r) => <span className="flex flex-col items-end md:items-start"><b className="tabular text-base">{r.stockQuantity}</b><AvailabilityBadge availability={r.status} /></span> },
            { key: 'threshold', header: 'Alert at', render: (r) => <ThresholdCell key={r.lowStockThreshold} row={r} onSaved={(p) => patch(r.productId, p)} /> },
            { key: 'updatedAt', header: 'Updated', render: (r) => <span className="text-xs text-muted">{formatDateTime(r.updatedAt)}</span> },
            { key: 'a', header: '', className: 'md:text-right', render: (r) => <Button size="sm" variant="secondary" onClick={() => setAdjust(r)}>Update stock</Button> },
          ]} />
      )}
      {data && <Pagination className="mt-6" page={page} totalPages={data.totalPages} onChange={(p) => setQ({ page: p || null }, { keepPage: true })} />}
      <StockAdjustModal open={!!adjust} product={adjust} onClose={() => setAdjust(null)}
        onDone={(r) => { patch(adjust.productId, { stockQuantity: r.stockQuantity, status: r.status, updatedAt: new Date().toISOString() }); setFlash(adjust.productId) }} />
    </div>
  )
}
