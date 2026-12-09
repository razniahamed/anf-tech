import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, LogOut, Package } from 'lucide-react'
import { Button, Card, EmptyState, ErrorState, Input, Pagination, Select, Skeleton, StatusBadge } from '../../../components/ui'
import { PageTransition } from '../../../components/motion'
import { OrderTimeline } from '../../../components/order'
import { useAuth, useToast } from '../../../context/AppProviders'
import { useApi, useDocumentTitle } from '../../../hooks'
import { accountService } from '../../../services/shopService'
import { fieldMap } from '../../../services/apiClient'
import { paths } from '../../../routes/paths'
import { formatDate, formatDateTime, formatLKR } from '../../../utils'
import { DISTRICTS } from '../../../utils/constants'
import { useI18n } from '../../../i18n'

function AccountShell({ title, children }) {
  useDocumentTitle(title)
  const { t } = useI18n()
  const { logout } = useAuth()
  const navigate = useNavigate()
  return (
    <PageTransition className="container-page max-w-4xl py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold">{title}</h1>
        <div className="flex flex-wrap gap-2">
          <Button as={Link} to={paths.account} variant="ghost" size="sm">{t('account.profile')}</Button>
          <Button as={Link} to={paths.myOrders} variant="ghost" size="sm" icon={Package}>{t('account.myOrders')}</Button>
          <Button variant="ghost" size="sm" icon={LogOut} onClick={async () => { await logout(); navigate('/') }}>{t('account.logOut')}</Button>
        </div>
      </div>
      {children}
    </PageTransition>
  )
}

export function AccountPage() {
  const { t } = useI18n()
  const toast = useToast()
  const { setUser, user } = useAuth()
  const { data, loading, error, reload } = useApi(() => accountService.profile(), [])
  const [profile, setProfile] = useState({ fullName: '', phone: '' })
  const [addr, setAddr] = useState({ recipientName: '', phone: '', addressLine1: '', addressLine2: '', city: '', district: '' })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [errs, setErrs] = useState({})
  const [busy, setBusy] = useState('')

  useEffect(() => {
    if (!data) return
    setProfile({ fullName: data.fullName, phone: (data.phone || '').replace(/^\+94/, '0') })
    const a = data.defaultAddress
    setAddr({
      recipientName: a?.recipientName || data.fullName, phone: (a?.phone || data.phone || '').replace(/^\+94/, '0'),
      addressLine1: a?.addressLine1 || '', addressLine2: a?.addressLine2 || '', city: a?.city || '', district: a?.district || '',
    })
  }, [data])

  const run = (key, fn, ok) => async (e) => {
    e.preventDefault()
    setBusy(key); setErrs({})
    try { await fn(); toast.success(ok) } catch (err) { setErrs({ [key]: fieldMap(err), [`${key}Msg`]: err.message }); toast.error(err) } finally { setBusy('') }
  }

  if (error) return <AccountShell title={t('account.myAccount')}><ErrorState error={error} onRetry={reload} /></AccountShell>
  if (loading) return <AccountShell title={t('account.myAccount')}><Skeleton className="h-64 rounded-xl" /></AccountShell>

  return (
    <AccountShell title={t('account.myAccount')}>
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold">{t('account.profile')}</h2>
          <form className="space-y-4" onSubmit={run('profile', async () => {
            const p = await accountService.updateProfile(profile)
            setUser({ ...user, fullName: p.fullName, phone: p.phone })
          }, t('account.profileSaved'))}>
            <Input label={t('auth.fullName')} value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} error={errs.profile?.fullName} />
            <Input label={t('auth.email')} value={data.email} disabled hint={t('account.emailHint')} />
            <Input label={t('auth.mobile')} type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} error={errs.profile?.phone} />
            <Button type="submit" loading={busy === 'profile'}>{t('account.saveProfile')}</Button>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold">{t('account.changePassword')}</h2>
          <form className="space-y-4" onSubmit={run('pw', async () => {
            await accountService.changePassword(pw)
            setPw({ currentPassword: '', newPassword: '', confirmPassword: '' })
          }, t('account.passwordChanged'))}>
            <Input label={t('account.currentPassword')} type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            <Input label={t('account.newPassword')} type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} error={errs.pw?.newPassword} hint={t('account.newPasswordHint')} />
            <Input label={t('account.confirmNewPassword')} type="password" autoComplete="new-password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} />
            {errs.pwMsg && <p className="text-sm text-danger">{errs.pwMsg}</p>}
            <Button type="submit" variant="secondary" loading={busy === 'pw'}>{t('account.changePassword')}</Button>
          </form>
        </Card>
        <Card className="p-5 md:col-span-2">
          <h2 className="mb-1 text-lg font-semibold">{t('account.defaultAddress')}</h2>
          <p className="mb-4 text-sm text-muted">{t('account.prefilled')}</p>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={run('addr', () => accountService.updateAddress(addr), t('account.addressSaved'))}>
            {[['recipientName', 'account.recipientName'], ['phone', 'auth.mobile'], ['addressLine1', 'checkout.address'], ['addressLine2', 'checkout.address2'], ['city', 'checkout.city']].map(([k, l]) => (
              <Input key={k} label={t(l)} value={addr[k]} onChange={(e) => setAddr({ ...addr, [k]: e.target.value })} error={errs.addr?.[k]} />
            ))}
            <Select label={t('checkout.district')} value={addr.district} onChange={(e) => setAddr({ ...addr, district: e.target.value })} placeholder={t('checkout.chooseDistrict')} error={errs.addr?.district}>
              {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </Select>
            <div className="sm:col-span-2"><Button type="submit" loading={busy === 'addr'}>{t('account.saveAddress')}</Button></div>
          </form>
        </Card>
      </div>
    </AccountShell>
  )
}

export function MyOrdersPage() {
  const [page, setPage] = useState(0)
  const { t } = useI18n()
  const { data, loading, error, reload } = useApi(() => accountService.orders(page), [page])
  return (
    <AccountShell title={t('account.myOrders')}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
        : data.content.length === 0 ? <EmptyState icon={Package} title={t('account.noOrdersTitle')} message={t('account.noOrdersText')} action={<Button as={Link} to="/browse">{t('account.startShopping')}</Button>} />
        : (
          <ul className="space-y-3">
            {data.content.map((o) => (
              <li key={o.orderNumber}>
                <Link to={paths.myOrder(o.orderNumber)} className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-white p-4 ring-1 ring-line transition hover:ring-brand-bright">
                  <div className="min-w-40 flex-1"><p className="font-semibold">{o.orderNumber}</p><p className="text-sm text-muted">{t('account.orderMeta', { date: formatDate(o.createdAt), count: o.itemCount })}</p></div>
                  <StatusBadge status={o.status} />
                  <span className="tabular font-bold">{formatLKR(o.totalAmount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      {data && <Pagination className="mt-6" page={page} totalPages={data.totalPages} onChange={setPage} />}
    </AccountShell>
  )
}

export function MyOrderDetailsPage() {
  const { orderNumber } = useParams()
  const { t } = useI18n()
  const { data: o, loading, error, reload } = useApi(() => accountService.order(orderNumber), [orderNumber])
  return (
    <AccountShell title={t('confirmation.order', { number: orderNumber })}>
      <Link to={paths.myOrders} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" />{t('account.allOrders')}</Link>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <Skeleton className="h-64 rounded-xl" />
        : (
          <div className="grid gap-6 md:grid-cols-[1fr_300px]">
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between"><span className="text-sm text-muted">{formatDateTime(o.createdAt)}</span><StatusBadge status={o.status} /></div>
              <ul className="space-y-2 border-y border-line py-4 text-sm">
                {o.items.map((i) => <li key={i.productId} className="flex justify-between gap-3"><span>{i.quantity} × {i.productName}</span><span className="tabular">{formatLKR(i.lineTotal)}</span></li>)}
              </ul>
              <div className="flex justify-between pt-3 font-bold"><span>{t('common.total')}</span><span className="tabular">{formatLKR(o.totalAmount)}</span></div>
              <div className="mt-4 rounded-lg bg-mist p-3 text-sm">
                <p className="font-semibold">{o.customer.fullName} · {o.customer.phone}</p>
                <p>{[o.customer.addressLine1, o.customer.addressLine2, o.customer.city, t('confirmation.district', { district: o.customer.district })].filter(Boolean).join(', ')}</p>
                {o.note && <p className="mt-2 text-muted">{t('account.note', { note: o.note })}</p>}
              </div>
            </Card>
            <Card className="p-5"><h2 className="mb-4 font-semibold">{t('account.progress')}</h2><OrderTimeline history={o.history} /></Card>
          </div>
        )}
    </AccountShell>
  )
}
