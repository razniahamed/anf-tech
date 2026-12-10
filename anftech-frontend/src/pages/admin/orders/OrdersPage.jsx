import { useNavigate } from 'react-router'
import { AlertTriangle, ShoppingBag } from 'lucide-react'
import { EmptyState, ErrorState, Input, PageHeader, Pagination, StatusBadge } from '../../../components/ui'
import { DataTable, TableSearch } from '../../../components/admin'
import { useApi, useDocumentTitle, useQueryParams } from '../../../hooks'
import { adminOrderService } from '../../../services/admin/adminService'
import { paths } from '../../../routes/paths'
import { cx, formatDateTime, formatLKR } from '../../../utils'
import { ORDER_STATUS, ORDER_STATUSES } from '../../../utils/constants'

export default function OrdersPage() {
  useDocumentTitle('Orders')
  const navigate = useNavigate()
  const [q, setQ] = useQueryParams()
  const page = Number(q.page || 0)
  const statuses = q.status ? q.status.split(',') : []
  const { data, loading, error, reload } = useApi(
    () => adminOrderService.list({ q: q.q, status: statuses.length ? statuses : undefined, from: q.from, to: q.to, page, size: 20, sort: q.sort }),
    [JSON.stringify(q)],
  )
  const toggle = (s) => {
    const next = statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s]
    setQ({ status: next.join(',') })
  }
  return (
    <div>
      <PageHeader title="Orders" subtitle={data ? `${data.totalElements} order(s)` : ' '} />
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <TableSearch value={q.q} onChange={(v) => setQ({ q: v })} placeholder="Order no., name or phone" />
        <Input type="date" aria-label="From date" value={q.from || ''} onChange={(e) => setQ({ from: e.target.value })} className="w-40" />
        <Input type="date" aria-label="To date" value={q.to || ''} onChange={(e) => setQ({ to: e.target.value })} className="w-40" />
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {ORDER_STATUSES.map((s) => (
          <button key={s} onClick={() => toggle(s)}
            className={cx('h-9 shrink-0 rounded-full px-3 text-sm font-medium ring-1 transition', statuses.includes(s) ? 'bg-brand text-white ring-brand' : 'bg-surface ring-line hover:ring-brand-bright')}>
            {ORDER_STATUS[s].label}
          </button>
        ))}
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : (
        <DataTable loading={loading} rows={data?.content} onRowClick={(o) => navigate(paths.admin.order(o.id))}
          empty={<EmptyState icon={ShoppingBag} title="No orders found" message="Orders placed on the website appear here." />}
          columns={[
            { key: 'orderNumber', header: 'Order', render: (o) => <span className="flex items-center gap-1.5 font-semibold">{o.orderNumber}{o.stale && <AlertTriangle className="size-4 text-warning" aria-label="Pending for more than 3 days" />}</span> },
            { key: 'createdAt', header: 'Date', render: (o) => formatDateTime(o.createdAt) },
            { key: 'customer', header: 'Customer', render: (o) => <span><b>{o.customerName}</b><span className="block text-xs text-muted">{o.customerPhone} · {o.district}</span></span> },
            { key: 'itemCount', header: 'Items' },
            { key: 'totalAmount', header: 'Total', render: (o) => <span className="tabular font-semibold">{formatLKR(o.totalAmount)}</span> },
            { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
          ]} />
      )}
      {data && <Pagination className="mt-6" page={page} totalPages={data.totalPages} onChange={(p) => setQ({ page: p || null }, { keepPage: true })} />}
    </div>
  )
}
