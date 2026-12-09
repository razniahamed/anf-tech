import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { MessageCircle } from 'lucide-react'
import { Button, Card, Checkbox, Input, Select, Textarea } from '../../components/ui'
import { PageTransition } from '../../components/motion'
import { OrderSteps, Summary } from './CartPage'
import { useAuth, useCart, useToast } from '../../context/AppProviders'
import { useDocumentTitle } from '../../hooks'
import { accountService, orderService } from '../../services/shopService'
import { fieldMap } from '../../services/apiClient'
import { paths } from '../../routes/paths'
import { formatLKR, isDistrict, isEmail, isPhone, required, storage, validate } from '../../utils'
import { DISTRICTS } from '../../utils/constants'
import { useI18n } from '../../i18n'

const EMPTY = { fullName: '', phone: '', whatsappNumber: '', email: '', addressLine1: '', addressLine2: '', city: '', district: '' }
const rulesFor = (t) => ({
  fullName: [required(t('checkout.errFullName')), [(v) => v.trim().length >= 2, t('checkout.errFullName')]],
  phone: [required(t('checkout.errMobile')), [isPhone, t('checkout.errMobileInvalid')]],
  whatsappNumber: [[(v, all) => all.sameWa || !v || isPhone(v), t('checkout.errWhatsapp')]],
  email: [[(v) => !v || isEmail(v), t('checkout.errEmail')]],
  addressLine1: [required(t('checkout.errAddress'))],
  city: [required(t('checkout.errCity'))],
  district: [required(t('checkout.errDistrict')), [isDistrict, t('checkout.errDistrict')]],
})

export default function CheckoutPage() {
  const { t } = useI18n()
  const RULES = rulesFor(t)
  useDocumentTitle(t('checkout.docTitle'))
  const cart = useCart()
  const { user, isCustomer } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [f, setF] = useState(() => ({ ...EMPTY, ...storage.get('anf.checkoutDraft', {}), sameWa: true }))
  const [note, setNote] = useState('')
  const [saveAddress, setSaveAddress] = useState(true)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitting, setSubmitting] = useState(false)

  // pre-fill from the account (saved address) for logged-in customers
  useEffect(() => {
    if (!isCustomer) return
    accountService.profile().then((p) => {
      const a = p.defaultAddress
      setF((cur) => ({
        ...cur,
        fullName: cur.fullName || a?.recipientName || p.fullName || '',
        phone: cur.phone || (a?.phone || p.phone || '').replace(/^\+94/, '0'),
        email: cur.email || p.email || '',
        addressLine1: cur.addressLine1 || a?.addressLine1 || '',
        addressLine2: cur.addressLine2 || a?.addressLine2 || '',
        city: cur.city || a?.city || '',
        district: cur.district || a?.district || '',
      }))
    }).catch(() => {})
  }, [isCustomer])

  useEffect(() => {
    const { sameWa, ...draft } = f
    storage.set('anf.checkoutDraft', draft)
  }, [f])

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setF((cur) => {
      const next = { ...cur, [k]: v }
      if (touched[k]) setErrors((er) => ({ ...er, [k]: validate(next, { [k]: RULES[k] || [] })[k] }))
      return next
    })
  }
  const blur = (k) => () => {
    setTouched((t) => ({ ...t, [k]: true }))
    if (RULES[k]) setErrors((er) => ({ ...er, [k]: validate(f, { [k]: RULES[k] })[k] }))
  }

  if (!cart.loading && !cart.items.length && !submitting) return <Navigate to={paths.cart} replace />

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate(f, RULES)
    setErrors(errs)
    setTouched(Object.fromEntries(Object.keys(RULES).map((k) => [k, true])))
    if (Object.keys(errs).length) {
      document.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    setSubmitting(true)
    try {
      const order = await orderService.place({
        customer: {
          fullName: f.fullName.trim(), phone: f.phone, whatsappNumber: f.sameWa ? null : f.whatsappNumber || null,
          email: f.email || null, addressLine1: f.addressLine1, addressLine2: f.addressLine2 || null, city: f.city, district: f.district,
        },
        note: note || null,
        items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        saveAsDefaultAddress: isCustomer ? saveAddress : undefined,
      })
      storage.set('anf.lastOrder', order, true)
      await cart.clear()
      navigate(paths.confirmation, { replace: true })
    } catch (err) {
      setSubmitting(false)
      if (err.code === 'VALIDATION_FAILED') setErrors(fieldMap(err))
      if (err.code === 'INSUFFICIENT_STOCK' || err.status === 404) {
        await cart.refresh()
        toast.error(`${err.message} ${t('checkout.cartUpdated')}`)
        navigate(paths.cart)
        return
      }
      toast.error(err)
    }
  }

  const fld = (k, props) => (
    <Input value={f[k]} onChange={set(k)} onBlur={blur(k)} error={touched[k] && errors[k]} name={k} {...props} />
  )

  return (
    <PageTransition className="container-page py-8">
      <h1 className="mb-1 text-[28px] font-bold">{t('checkout.title')}</h1>
      <p className="mb-6 text-sm text-muted">
        {user ? t('checkout.orderingAs', { name: user.fullName }) : <>{t('checkout.orderingAsGuest')} <Link to={paths.login(paths.checkout)} className="font-semibold text-brand hover:underline">{t('checkout.logIn')}</Link> {t('checkout.toSave')}</>}
      </p>
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">{t('checkout.deliveryDetails')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {fld('fullName', { label: t('checkout.fullName'), required: true, autoComplete: 'name', className: 'sm:col-span-2' })}
            {fld('phone', { label: t('checkout.mobile'), required: true, type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '07X XXX XXXX' })}
            {fld('email', { label: t('checkout.email'), type: 'email', autoComplete: 'email', hint: t('common.optional') })}
            <Checkbox className="sm:col-span-2" label={t('checkout.sameWhatsapp')} checked={f.sameWa} onChange={set('sameWa')} />
            {!f.sameWa && fld('whatsappNumber', { label: t('checkout.whatsapp'), type: 'tel', inputMode: 'tel', placeholder: '07X XXX XXXX' })}
            {fld('addressLine1', { label: t('checkout.address'), required: true, autoComplete: 'address-line1', className: 'sm:col-span-2', placeholder: t('checkout.addressPlaceholder') })}
            {fld('addressLine2', { label: t('checkout.address2'), autoComplete: 'address-line2', className: 'sm:col-span-2', hint: t('common.optional') })}
            {fld('city', { label: t('checkout.city'), required: true, autoComplete: 'address-level2' })}
            <Select label={t('checkout.district')} required value={f.district} onChange={set('district')} onBlur={blur('district')}
              error={touched.district && errors.district} placeholder={t('checkout.chooseDistrict')}>
              {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <Textarea label={t('checkout.note')} rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
            placeholder={t('checkout.notePlaceholder')} hint={t('common.optional')} />
          {isCustomer && <Checkbox label={t('checkout.saveDefault')} checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />}
        </Card>
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Summary count={cart.itemCount} total={cart.total}>
            <ul className="mt-4 max-h-56 space-y-2 overflow-y-auto border-t border-line pt-4 text-sm">
              {cart.items.map((i) => (
                <li key={i.productId} className="flex justify-between gap-3">
                  <span className="line-clamp-2">{i.quantity} × {i.name}</span><span className="tabular shrink-0">{formatLKR(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <Button type="submit" size="lg" className="mt-5 w-full" loading={submitting} icon={MessageCircle}>
              {t('checkout.placeOrder')}
            </Button>
            <p className="mt-3 text-center text-xs text-muted">{t('checkout.noPayment')}</p>
          </Summary>
          <Card className="p-5"><OrderSteps /></Card>
        </div>
      </form>
    </PageTransition>
  )
}
