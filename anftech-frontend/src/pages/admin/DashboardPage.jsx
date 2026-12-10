import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, BookOpen, CheckCircle2, Clock, FileText, Package, PackageX, ShoppingBag, Users } from 'lucide-react'
import { Card, ErrorState, PageHeader, Select, Skeleton, StatusBadge } from '../../components/ui'
import { DataTable, StatCard } from '../../components/admin'
import { useApi, useDocumentTitle } from '../../hooks'
import { dashboardService } from '../../services/admin/adminService'
import { paths } from '../../routes/paths'
import { formatDate, formatDateTime, formatLKR } from '../../utils'
import { ORDER_STATUS } from '../../utils/constants'
import { useTheme } from '../../components/theme'

const STATUS_COLORS = {
  PENDING: '#9CA3AF', CONTACTED: '#93A8F5', CONFIRMED: '#0C2C9E', PROCESSING: '#1749E8',
  READY_FOR_DELIVERY: '#B45309', DELIVERED: '#15803D', CANCELLED: '#B91C1C',
}
// brighter versions so bars stay visible on the dark dashboard
const STATUS_COLORS_DARK = {
  PENDING: '#6b7591', CONTACTED: '#93A8F5', CONFIRMED: '#5b83ff', PROCESSING: '#3561ff',
  READY_FOR_DELIVERY: '#f5b544', DELIVERED: '#3ecf8e', CANCELLED: '#f87171',
}

function ChartCard({ title, children, action }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-base font-semibold">{title}</h2>{action}</div>
      {children}
    </Card>
  )
}

export default function DashboardPage() {
  const { theme } = useTheme()
  const dark = theme === 'dark'
  // recharts draws SVG attributes, so colours are picked per mode here
  const chart = dark
    ? { grid: '#222a43', bar: '#5b83ff', cursor: 'rgba(91,131,255,0.12)', tick: '#8b94aa', tip: { backgroundColor: '#0e1428', border: '1px solid #222a43', borderRadius: 12, color: '#eef1f8' } }
    : { grid: '#E5E7EB', bar: '#0C2C9E', cursor: '#EEF2FE', tick: '#667085', tip: { backgroundColor: '#ffffff', border: '1px solid #e6e8ef', borderRadius: 12 } }
  useDocumentTitle('Dashboard')
  const navigate = useNavigate()
  const [days, setDays] = useState(30)
  const summary = useApi(() => dashboardService.summary(), [])
  const charts = useApi(() => dashboardService.charts(days), [days])
  const recent = useApi(() => dashboardService.recent(), [])
  const attention = useApi(() => dashboardService.attention(), [])

  if (summary.error) return <ErrorState error={summary.error} onRetry={summary.reload} />
  const s = summary.data
  const stats = [
    ['Products', s?.totalProducts, Package, 'brand', paths.admin.products],
    ['Books', s?.totalBooks, BookOpen, 'brand'],
    ['Papers', s?.totalPapers, FileText, 'brand'],
    ['Orders', s?.totalOrders, ShoppingBag, 'brand', paths.admin.orders],
    ['Pending orders', s?.pendingOrders, Clock, 'warn', `${paths.admin.orders}?status=PENDING`],
    ['Delivered', s?.completedOrders, CheckCircle2, 'ok'],
    ['Customers', s?.totalCustomers, Users, 'brand', paths.admin.customers],
    ['Low / out of stock', (s?.lowStockProducts || 0) + (s?.outOfStockProducts || 0), PackageX, 'danger', `${paths.admin.inventory}?stockStatus=LOW`],
  ]
  const perDay = (charts.data?.ordersPerDay || []).map((d) => ({ ...d, label: formatDate(d.date).replace(/ \d{4}$/, '') }))

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Today at a glance" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, icon, tone, to]) => summary.loading
          ? <Skeleton key={label} className="h-[76px] rounded-xl" />
          : <StatCard key={label} label={label} value={value} icon={icon} tone={tone} to={to} />)}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <ChartCard title="Orders per day" action={
          <Select aria-label="Period" value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-36">
            <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </Select>}>
          {charts.loading ? <Skeleton className="h-64" /> : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={perDay}>
                  <CartesianGrid vertical={false} stroke={chart.grid} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: chart.tick }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: chart.tick }} tickLine={false} axisLine={false} width={28} />
                  <Tooltip formatter={(v, n) => (n === 'amount' ? formatLKR(v) : v)} labelClassName="font-semibold" cursor={{ fill: chart.cursor }} contentStyle={chart.tip} />
                  <Bar dataKey="count" name="Orders" fill={chart.bar} radius={[4, 4, 0, 0]} animationDuration={600} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
        <ChartCard title="Orders by status">
          {charts.loading ? <Skeleton className="h-64" /> : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={(charts.data?.ordersByStatus || []).map((x) => ({ ...x, label: ORDER_STATUS[x.status]?.label }))} layout="vertical" margin={{ left: 10 }}>
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis type="category" dataKey="label" width={118} tick={{ fontSize: 12, fill: chart.tick }} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: chart.cursor }} contentStyle={chart.tip} />
                  <Bar dataKey="count" name="Orders" radius={[0, 4, 4, 0]} animationDuration={600}>
                    {(charts.data?.ordersByStatus || []).map((x) => <Cell key={x.status} fill={(dark ? STATUS_COLORS_DARK : STATUS_COLORS)[x.status]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-base font-semibold">Recent orders</h2>
            <Link to={paths.admin.orders} className="text-sm font-semibold text-brand hover:underline">All orders</Link></div>
          <DataTable loading={recent.loading} rows={recent.data} onRowClick={(o) => navigate(paths.admin.order(o.id))}
            empty={<p className="p-6 text-center text-sm text-muted">No orders yet.</p>}
            columns={[
              { key: 'orderNumber', header: 'Order', render: (o) => <span className="font-semibold">{o.orderNumber}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'createdAt', header: 'Date', render: (o) => formatDateTime(o.createdAt) },
              { key: 'totalAmount', header: 'Total', render: (o) => <span className="tabular">{formatLKR(o.totalAmount)}</span> },
              { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
            ]} />
        </div>
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold"><AlertTriangle className="size-4 text-warning" />Needs attention</h2>
          {attention.loading ? <Skeleton className="h-40" /> : (
            <div className="space-y-5 text-sm">
              <div>
                <p className="mb-2 font-semibold">Pending for more than 3 days ({attention.data.stalePendingOrders.length})</p>
                {attention.data.stalePendingOrders.length === 0 ? <p className="text-muted">None – nice work.</p> : (
                  <ul className="space-y-1">{attention.data.stalePendingOrders.slice(0, 5).map((o) => (
                    <li key={o.id}><Link to={paths.admin.order(o.id)} className="flex justify-between hover:text-brand"><span>{o.orderNumber} · {o.customerName}</span><span className="text-muted">{formatDate(o.createdAt)}</span></Link></li>
                  ))}</ul>
                )}
              </div>
              <div>
                <p className="mb-2 font-semibold">Low or out of stock ({attention.data.lowStock.length})</p>
                {attention.data.lowStock.length === 0 ? <p className="text-muted">All products have enough stock.</p> : (
                  <ul className="space-y-1">{attention.data.lowStock.slice(0, 6).map((p) => (
                    <li key={p.productId} className="flex justify-between gap-3">
                      <Link to={`${paths.admin.inventory}?q=${encodeURIComponent(p.name)}`} className="line-clamp-1 hover:text-brand">{p.name}</Link>
                      <span className={p.stockQuantity === 0 ? 'font-semibold text-danger' : 'font-semibold text-warning'}>{p.stockQuantity}</span>
                    </li>
                  ))}</ul>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
