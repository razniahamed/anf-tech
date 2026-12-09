import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Copy, MessageCircle, Phone, User } from 'lucide-react'
import { Badge, Button, Card, ErrorState, Modal, PageHeader, Skeleton, StatusBadge, Textarea } from '../../../components/ui'
import { OrderTimeline } from '../../../components/order'
import { useToast } from '../../../context/AppProviders'
import { useApi, useDocumentTitle } from '../../../hooks'
import { adminOrderService } from '../../../services/admin/adminService'
import { paths } from '../../../routes/paths'
import { formatDateTime, formatLKR } from '../../../utils'
import { ORDER_STATUS } from '../../../utils/constants'

const CONSEQUENCE = {
  CONFIRMED: 'Stock will be deducted for every item in this order.',
  CANCELLED: 'The order will be closed. If stock was already deducted, it is put back.',
  DELIVERED: 'The order will be closed as delivered. This is final.',
}

export default function OrderDetailsPage() {
  const { id } = useParams()
  const toast = useToast()
  const { data: o, loading, error, reload, setData } = useApi(() => adminOrderService.get(id), [id])
  const [change, setChange] = useState(null)
  const [note, setNote] = useState('')
  const [adminNote, setAdminNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [shortage, setShortage] = useState(null)
  useDocumentTitle(o ? `Order ${o.orderNumber}` : 'Order')
  useEffect(() => { if (o) setAdminNote(o.adminNote || '') }, [o?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const applyStatus = async () => {
    setBusy(true); setShortage(null)
    try {
      setData(await adminOrderService.setStatus(id, { status: change, note: note || null, version: o.version }))
      toast.success(`Order marked as ${ORDER_STATUS[change].label}`)
      setChange(null); setNote('')
    } catch (e) {
      if (e.code === 'INSUFFICIENT_STOCK') setShortage(e.details)
      else if (e.code === 'STALE_DATA') { toast.error(e); setChange(null); reload() }
      else toast.error(e)
    } finally { setBusy(false) }
  }
  const saveNote = async () => {
    try { setData(await adminOrderService.setNote(id, adminNote)); toast.success('Note saved') } catch (e) { toast.error(e) }
  }
  const copyMessage = async () => {
    try { const r = await adminOrderService.whatsapp(id); await navigator.clipboard.writeText(r.message); toast.success('Order text copied') } catch (e) { toast.error(e) }
  }

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading) return <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-72 rounded-xl" /></div>
  const c = o.customer

  return (
    <div>
      <Link to={paths.admin.orders} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" />Orders</Link>
      <PageHeader title={`Order ${o.orderNumber}`} subtitle={`Placed ${formatDateTime(o.createdAt)}`}
        actions={<><StatusBadge status={o.status} />{o.stockDeducted && <Badge className="bg-brand-50 text-brand">Stock deducted</Badge>}</>} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Update status</h2>
            {o.allowedNext.length === 0 ? <p className="text-sm text-muted">This order is closed ({ORDER_STATUS[o.status].label}).</p> : (
              <div className="flex flex-wrap gap-2">
                {o.allowedNext.map((s) => (
                  <Button key={s} size="sm" variant={s === 'CANCELLED' ? 'danger' : s === o.allowedNext[0] ? 'primary' : 'secondary'} onClick={() => { setChange(s); setShortage(null) }}>
                    {s === 'CANCELLED' ? 'Cancel order' : `Mark as ${ORDER_STATUS[s].label}`}
                  </Button>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Items</h2>
            <ul className="divide-y divide-line text-sm">
              {o.items.map((i) => (
                <li key={i.productId} className="flex items-center justify-between gap-3 py-2.5">
                  <span>{i.productName}<span className="block text-xs text-muted">{i.quantity} × {formatLKR(i.unitPrice)}</span></span>
                  <span className="tabular font-semibold">{formatLKR(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between border-t border-line pt-3 text-base font-bold"><span>Total</span><span className="tabular">{formatLKR(o.totalAmount)}</span></div>
            <p className="mt-1 text-xs text-muted">Delivery charges are agreed with the customer on WhatsApp.</p>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Internal note</h2>
            <Textarea aria-label="Internal note" rows={3} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} hint="Only staff can see this." />
            <Button size="sm" variant="secondary" className="mt-3" onClick={saveNote} disabled={adminNote === (o.adminNote || '')}>Save note</Button>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Customer</h2>
            <p className="font-semibold">{c.fullName}</p>
            <p className="text-sm">{c.phone}{c.whatsappNumber && c.whatsappNumber !== c.phone ? ` · WhatsApp ${c.whatsappNumber}` : ''}</p>
            {c.email && <p className="text-sm text-muted">{c.email}</p>}
            <p className="mt-2 text-sm text-body">{[c.addressLine1, c.addressLine2, c.city, `${c.district} District`].filter(Boolean).join(', ')}</p>
            {o.customerNote && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-body"><b>Customer note:</b> {o.customerNote}</p>}
            <div className="mt-4 grid gap-2">
              {o.customerWhatsappUrl && <Button as="a" href={o.customerWhatsappUrl} target="_blank" rel="noopener noreferrer" icon={MessageCircle} size="sm">Chat on WhatsApp</Button>}
              <Button as="a" href={`tel:${c.phone}`} variant="secondary" size="sm" icon={Phone}>Call</Button>
              <Button variant="ghost" size="sm" icon={Copy} onClick={copyMessage}>Copy order text</Button>
              {o.userId && <Button as={Link} to={paths.admin.customer(o.userId)} variant="ghost" size="sm" icon={User}>Customer account</Button>}
            </div>
          </Card>
          <Card className="p-5"><h2 className="mb-4 font-semibold">History</h2><OrderTimeline history={o.history} /></Card>
        </div>
      </div>

      <Modal open={!!change} onClose={() => setChange(null)} title={change ? (change === 'CANCELLED' ? 'Cancel this order?' : `Mark as ${ORDER_STATUS[change].label}?`) : ''}
        footer={<><Button variant="ghost" onClick={() => setChange(null)}>Back</Button>
          <Button variant={change === 'CANCELLED' ? 'danger' : 'primary'} loading={busy} onClick={applyStatus}>{change === 'CANCELLED' ? 'Cancel order' : 'Confirm'}</Button></>}>
        {change && (
          <div className="space-y-4">
            {(CONSEQUENCE[change] || (!o.stockDeducted && change !== 'CONTACTED' && CONSEQUENCE.CONFIRMED)) && (
              <p className="text-sm text-body">{CONSEQUENCE[change] || CONSEQUENCE.CONFIRMED}</p>
            )}
            {shortage && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-danger" role="alert">
                <p className="font-semibold">Not enough stock to confirm:</p>
                <ul className="mt-1 list-disc pl-5">{shortage.map((s) => <li key={s.productId}>{s.name}: need {s.required}, have {s.available}</li>)}</ul>
                <Link to={paths.admin.inventory} className="mt-2 inline-block font-semibold underline">Restock in Inventory</Link>
              </div>
            )}
            <Textarea label="Note (optional)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="E.g. Paid by bank transfer" />
          </div>
        )}
      </Modal>
    </div>
  )
}
