import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { LogOut } from 'lucide-react'
import { Button, Card, ErrorState, Input, Skeleton } from '../../../components/ui'
import { PageTransition } from '../../../components/motion'
import { useAuth, useToast } from '../../../context/AppProviders'
import { useApi, useDocumentTitle } from '../../../hooks'
import { accountService } from '../../../services/shopService'
import { fieldMap } from '../../../services/apiClient'
import { paths } from '../../../routes/paths'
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
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [errs, setErrs] = useState({})
  const [busy, setBusy] = useState('')

  useEffect(() => {
    if (!data) return
    setProfile({ fullName: data.fullName, phone: (data.phone || '').replace(/^\+94/, '0') })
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
      </div>
    </AccountShell>
  )
}
