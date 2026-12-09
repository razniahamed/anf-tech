import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Button, Input } from '../../../components/ui'
import { useAuth, useToast } from '../../../context/AppProviders'
import { useDocumentTitle } from '../../../hooks'
import { fieldMap } from '../../../services/apiClient'
import { paths } from '../../../routes/paths'
import { isEmail, isPassword, isPhone, required, validate } from '../../../utils'
import { useI18n } from '../../../i18n'

function safeNext(next) {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/admin') ? next : paths.account
}

export function LoginPage() {
  const { t } = useI18n()
  useDocumentTitle(t('auth.loginDocTitle'))
  const { login, isCustomer, isAdmin } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [f, setF] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const next = safeNext(params.get('next'))

  if (isCustomer) return <Navigate to={next} replace />

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate(f, { email: [required(t('auth.errEnterEmail')), [isEmail, t('auth.errValidEmail')]], password: [required(t('auth.errEnterPassword'))] })
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true); setFormError('')
    try {
      const u = await login(f)
      navigate(u.role === 'CUSTOMER' ? next : paths.admin.dashboard, { replace: true })
    } catch (err) {
      setFormError(err.message)
      setErrors(fieldMap(err))
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold">{t('auth.welcomeBack')}</h1>
        <p className="mt-1 text-sm text-muted">{t('auth.loginSubtitle')}</p>
      </div>
      {isAdmin && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand">{t('auth.adminNotice')} <Link className="font-semibold underline" to={paths.admin.dashboard}>{t('auth.goDashboard')}</Link></p>}
      {formError && <p className="rounded-lg bg-red-50 p-3 text-sm text-danger" role="alert">{formError}</p>}
      <Input label={t('auth.email')} type="email" autoComplete="email" value={f.email} error={errors.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
      <Input label={t('auth.password')} type="password" autoComplete="current-password" value={f.password} error={errors.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
      <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.logIn')}</Button>
      <p className="text-center text-sm text-muted">{t('auth.newHere')} <Link to={`${paths.signup}${params.get('next') ? `?next=${encodeURIComponent(params.get('next'))}` : ''}`} className="font-semibold text-brand hover:underline">{t('auth.createAccountLink')}</Link></p>
      <p className="text-center text-xs text-muted">{t('auth.forgot')}</p>
    </form>
  )
}

export function SignupPage() {
  const { t } = useI18n()
  useDocumentTitle(t('auth.signupDocTitle'))
  const { register, isCustomer } = useAuth()
  const toast = useToast()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [f, setF] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const next = safeNext(params.get('next'))
  if (isCustomer) return <Navigate to={next} replace />

  const rules = {
    fullName: [required(t('auth.errEnterName')), [(v) => v.trim().length >= 2, t('auth.errEnterName')]],
    email: [required(t('auth.errEnterEmail')), [isEmail, t('auth.errValidEmail')]],
    phone: [required(t('checkout.errMobile')), [isPhone, t('checkout.errMobileInvalid')]],
    password: [[isPassword, t('auth.errPassword')]],
    confirmPassword: [[(v, all) => v === all.password, t('auth.errPasswordMatch')]],
  }
  const submit = async (e) => {
    e.preventDefault()
    const errs = validate(f, rules)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await register(f)
      toast.success(t('auth.accountReady'))
      navigate(next, { replace: true })
    } catch (err) {
      const m = fieldMap(err)
      if (err.code === 'DUPLICATE') m.email = err.message
      setErrors(m)
      if (!Object.keys(m).length) toast.error(err)
    } finally { setBusy(false) }
  }
  const fld = (k, props) => <Input value={f[k]} error={errors[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} required {...props} />
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold">{t('auth.signupTitle')}</h1>
        <p className="mt-1 text-sm text-muted">{t('auth.signupSubtitle')}</p>
      </div>
      {fld('fullName', { label: t('auth.fullName'), autoComplete: 'name' })}
      {fld('email', { label: t('auth.email'), type: 'email', autoComplete: 'email' })}
      {fld('phone', { label: t('auth.mobile'), type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '07X XXX XXXX' })}
      {fld('password', { label: t('auth.password'), type: 'password', autoComplete: 'new-password', hint: t('auth.passwordHint') })}
      {fld('confirmPassword', { label: t('auth.confirmPassword'), type: 'password', autoComplete: 'new-password' })}
      <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.createAccount')}</Button>
      <p className="text-center text-sm text-muted">{t('auth.haveAccount')} <Link to={paths.login(params.get('next'))} className="font-semibold text-brand hover:underline">{t('auth.logIn')}</Link></p>
    </form>
  )
}
