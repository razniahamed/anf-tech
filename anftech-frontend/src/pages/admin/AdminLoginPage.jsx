import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { Lock } from 'lucide-react'
import { Button, Input } from '../../components/ui'
import { useAuth } from '../../context/AppProviders'
import { useDocumentTitle } from '../../hooks'
import { paths } from '../../routes/paths'
import { ForceLanguage } from '../../i18n'

export default function AdminLoginPage() {
  return <ForceLanguage lang="en"><AdminLoginForm /></ForceLanguage>
}

function AdminLoginForm() {
  useDocumentTitle('Admin login')
  const { adminLogin, isAdmin } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [f, setF] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const raw = params.get('next')
  const next = raw && raw.startsWith('/admin') ? raw : paths.admin.dashboard
  if (isAdmin) return <Navigate to={next} replace />

  const submit = async (e) => {
    e.preventDefault()
    if (!f.email || !f.password) { setError('Enter your email and password.'); return }
    setBusy(true); setError('')
    try { await adminLogin(f); navigate(next, { replace: true }) } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="text-center">
        <h1 className="flex items-center justify-center gap-2 text-2xl font-bold"><Lock className="size-5 text-brand" />Admin login</h1>
        <p className="mt-1 text-sm text-muted">For ANF TECH staff only.</p>
      </div>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-danger" role="alert">{error}</p>}
      <Input label="Email" type="email" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
      <Input label="Password" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
      <Button type="submit" size="lg" className="w-full" loading={busy}>Log in</Button>
    </form>
  )
}
