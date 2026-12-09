import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Users } from 'lucide-react'
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, PageHeader, Pagination, Select, Skeleton, StatusBadge, useConfirm } from '../../../components/ui'
import { DataTable, TableSearch } from '../../../components/admin'
import { useAuth, useToast } from '../../../context/AppProviders'
import { useApi, useDocumentTitle, useQueryParams } from '../../../hooks'
import { customerService } from '../../../services/admin/adminService'
import { paths } from '../../../routes/paths'
import { formatDate, formatDateTime, formatLKR, isPassword } from '../../../utils'

export function CustomersPage() {
  useDocumentTitle('Customers')
  const navigate = useNavigate()
  const [q, setQ] = useQueryParams()
  const page = Number(q.page || 0)
  const { data, loading, error, reload } = useApi(() => customerService.list({ q: q.q, active: q.active, page }), [q.q, q.active, page])
  return (
    <div>
      <PageHeader title="Customers" subtitle="Registered customer accounts. Guest orders are listed under Orders." />
      <div className="mb-4 flex flex-wrap gap-2">
        <TableSearch value={q.q} onChange={(v) => setQ({ q: v })} placeholder="Name, email or phone" />
        <Select aria-label="Status" value={q.active || ''} onChange={(e) => setQ({ active: e.target.value })} placeholder="All" className="w-36">
          <option value="true">Active</option><option value="false">Deactivated</option>
        </Select>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : (
        <DataTable loading={loading} rows={data?.content} onRowClick={(c) => navigate(paths.admin.customer(c.id))}
          empty={<EmptyState icon={Users} title="No customers yet" />}
          columns={[
            { key: 'fullName', header: 'Name', render: (c) => <span><b>{c.fullName}</b><span className="block text-xs text-muted">{c.email}</span></span> },
            { key: 'phone', header: 'Phone' },
            { key: 'orderCount', header: 'Orders' },
            { key: 'totalSpent', header: 'Total spent', render: (c) => <span className="tabular">{formatLKR(c.totalSpent)}</span> },
            { key: 'createdAt', header: 'Joined', render: (c) => formatDate(c.createdAt) },
            { key: 'active', header: 'Status', render: (c) => <Badge className={c.active ? 'bg-green-50 text-success' : 'bg-red-50 text-danger'}>{c.active ? 'Active' : 'Deactivated'}</Badge> },
          ]} />
      )}
      {data && <Pagination className="mt-6" page={page} totalPages={data.totalPages} onChange={(p) => setQ({ page: p || null }, { keepPage: true })} />}
    </div>
  )
}

export function CustomerDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { isSuperAdmin } = useAuth()
  const [confirm, dialog] = useConfirm()
  const [page, setPage] = useState(0)
  const [reset, setReset] = useState(null)
  const { data: c, loading, error, reload, setData } = useApi(() => customerService.get(id), [id])
  const orders = useApi(() => customerService.orders(id, page), [id, page])
  useDocumentTitle(c?.fullName || 'Customer')

  const toggle = async () => {
    if (c.active && !(await confirm({ title: 'Deactivate this account?', message: `${c.fullName} will be logged out and won't be able to log in. Their orders are kept.`, danger: true, confirmLabel: 'Deactivate' }))) return
    try { setData(await customerService.setActive(id, !c.active)); toast.success(c.active ? 'Account deactivated' : 'Account reactivated') } catch (e) { toast.error(e) }
  }
  const doReset = async () => {
    if (!isPassword(reset)) return toast.error('Use 8–64 characters with at least one letter and one number.')
    try { await customerService.resetPassword(id, reset); toast.success('Password reset – share it with the customer securely'); setReset(null) } catch (e) { toast.error(e) }
  }

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading) return <Skeleton className="h-64 rounded-xl" />
  const a = c.defaultAddress
  return (
    <div>
      <Link to={paths.admin.customers} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" />Customers</Link>
      <PageHeader title={c.fullName} subtitle={`Customer since ${formatDate(c.createdAt)}${c.lastLoginAt ? ` · last login ${formatDateTime(c.lastLoginAt)}` : ''}`}
        actions={isSuperAdmin && <>
          <Button variant="secondary" size="sm" onClick={() => setReset('')}>Reset password</Button>
          <Button variant={c.active ? 'danger' : 'primary'} size="sm" onClick={toggle}>{c.active ? 'Deactivate' : 'Reactivate'}</Button>
        </>} />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="space-y-3 p-5 text-sm">
          <p><span className="text-muted">Email</span><br /><b>{c.email}</b></p>
          <p><span className="text-muted">Phone</span><br /><b>{c.phone || '—'}</b></p>
          <p><span className="text-muted">Default address</span><br />{a ? `${a.recipientName}, ${[a.addressLine1, a.addressLine2, a.city, a.district].filter(Boolean).join(', ')}` : '—'}</p>
          <p><span className="text-muted">Orders</span><br /><b>{c.orderCount}</b> · {formatLKR(c.totalSpent)} (excluding cancelled)</p>
          <Badge className={c.active ? 'bg-green-50 text-success' : 'bg-red-50 text-danger'}>{c.active ? 'Active' : 'Deactivated'}</Badge>
        </Card>
        <div>
          <h2 className="mb-3 font-semibold">Orders</h2>
          <DataTable loading={orders.loading} rows={orders.data?.content} onRowClick={(o) => navigate(paths.admin.order(o.id))}
            empty={<p className="p-6 text-center text-sm text-muted">No orders yet.</p>}
            columns={[
              { key: 'orderNumber', header: 'Order', render: (o) => <b>{o.orderNumber}</b> },
              { key: 'createdAt', header: 'Date', render: (o) => formatDate(o.createdAt) },
              { key: 'totalAmount', header: 'Total', render: (o) => <span className="tabular">{formatLKR(o.totalAmount)}</span> },
              { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
            ]} />
          {orders.data && <Pagination className="mt-4" page={page} totalPages={orders.data.totalPages} onChange={setPage} />}
        </div>
      </div>
      <Modal open={reset !== null} onClose={() => setReset(null)} title="Reset password" size="sm"
        footer={<><Button variant="ghost" onClick={() => setReset(null)}>Cancel</Button><Button onClick={doReset}>Set password</Button></>}>
        <Input label="New password" type="text" value={reset || ''} onChange={(e) => setReset(e.target.value)} hint="8+ characters with a letter and a number." />
      </Modal>
      {dialog}
    </div>
  )
}
