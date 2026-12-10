import { useEffect, useMemo, useState } from 'react'
import { ImageUp, KeyRound, Pencil, Plus } from 'lucide-react'
import { Badge, Button, Card, EmptyState, ErrorState, IconButton, Input, Modal, PageHeader, Select, Skeleton, Textarea, Toggle, useConfirm } from '../../components/ui'
import { DataTable } from '../../components/admin'
import { useAuth, useToast } from '../../context/AppProviders'
import { useApi, useDocumentTitle } from '../../hooks'
import { adminSettingsService, adminUserService } from '../../services/admin/adminService'
import { fieldMap } from '../../services/apiClient'
import { formatDateTime, isPassword } from '../../utils'

// ================================================================== Admin users
export function AdminUsersPage() {
  useDocumentTitle('Admin users')
  const toast = useToast()
  const { user: me } = useAuth()
  const [confirm, dialog] = useConfirm()
  const { data, loading, error, reload, setData } = useApi(() => adminUserService.list(), [])
  const [edit, setEdit] = useState(null)
  const [pw, setPw] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const replace = (u) => setData((l) => l.map((x) => (x.id === u.id ? u : x)))

  const save = async () => {
    setBusy(true); setErrors({})
    try {
      const body = { fullName: edit.fullName, phone: edit.phone || null, role: edit.role }
      const u = edit.id ? await adminUserService.update(edit.id, body) : await adminUserService.create({ ...body, email: edit.email, password: edit.password })
      if (edit.id) replace(u); else setData((l) => [...l, u])
      toast.success('Saved'); setEdit(null)
    } catch (e) { setErrors(fieldMap(e)); toast.error(e) } finally { setBusy(false) }
  }
  const toggle = async (u) => {
    if (u.active && !(await confirm({ title: `Deactivate ${u.fullName}?`, message: 'They will be logged out and cannot log in until reactivated.', danger: true, confirmLabel: 'Deactivate' }))) return
    try { replace(await adminUserService.setActive(u.id, !u.active)) } catch (e) { toast.error(e) }
  }
  const resetPw = async () => {
    if (!isPassword(pw.password)) return toast.error('Use 8–64 characters with at least one letter and one number.')
    try { await adminUserService.resetPassword(pw.id, pw.password); toast.success('Password reset'); setPw(null) } catch (e) { toast.error(e) }
  }

  if (error) return <ErrorState error={error} onRetry={reload} />
  return (
    <div>
      <PageHeader title="Admin users" subtitle="Staff manage products and orders. Super Admins can also manage users and settings."
        actions={<Button icon={Plus} onClick={() => { setErrors({}); setEdit({ fullName: '', email: '', phone: '', role: 'STAFF', password: '' }) }}>Add admin</Button>} />
      <DataTable loading={loading} rows={data} empty={<EmptyState title="No admins" />}
        columns={[
          { key: 'fullName', header: 'Name', render: (u) => <span><b>{u.fullName}</b>{u.id === me.id && <span className="ml-2 text-xs text-muted">(you)</span>}<span className="block text-xs text-muted">{u.email}</span></span> },
          { key: 'role', header: 'Role', render: (u) => <Badge className="bg-brand-50 text-brand">{u.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Staff'}</Badge> },
          { key: 'lastLoginAt', header: 'Last login', render: (u) => (u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never') },
          { key: 'active', header: 'Status', render: (u) => (
            <button onClick={() => toggle(u)} disabled={u.id === me.id}><Badge className={u.active ? 'bg-green-50 text-success' : 'bg-red-50 text-danger'}>{u.active ? 'Active' : 'Deactivated'}</Badge></button>) },
          { key: 'a', header: '', className: 'md:text-right', render: (u) => (
            <span className="inline-flex gap-1">
              <IconButton label="Edit" icon={Pencil} onClick={() => { setErrors({}); setEdit({ ...u, phone: (u.phone || '').replace(/^\+94/, '0') }) }} />
              <IconButton label="Reset password" icon={KeyRound} onClick={() => setPw({ id: u.id, name: u.fullName, password: '' })} />
            </span>) },
        ]} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit admin' : 'Add admin'}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
        {edit && <div className="space-y-4">
          <Input label="Full name" required value={edit.fullName} error={errors.fullName} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} />
          {!edit.id && <Input label="Email" type="email" required value={edit.email} error={errors.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />}
          <Input label="Mobile number" type="tel" value={edit.phone || ''} error={errors.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
          <Select label="Role" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>
            <option value="STAFF">Staff – products, inventory, orders</option><option value="SUPER_ADMIN">Super Admin – everything</option>
          </Select>
          {!edit.id && <Input label="Temporary password" required value={edit.password} error={errors.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} hint="8+ characters with a letter and a number." />}
        </div>}
      </Modal>
      <Modal open={!!pw} onClose={() => setPw(null)} title={`Reset password – ${pw?.name || ''}`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setPw(null)}>Cancel</Button><Button onClick={resetPw}>Set password</Button></>}>
        {pw && <Input label="New password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} hint="8+ characters with a letter and a number." />}
      </Modal>
      {dialog}
    </div>
  )
}

// ================================================================== Settings
const GROUP_LABELS = { BUSINESS: 'Business & contact', WHATSAPP: 'WhatsApp ordering', SOCIAL: 'Social media', HOMEPAGE: 'Homepage', ABOUT: 'About page', SEO: 'Search engines', INVENTORY: 'Inventory' }
const LABELS = {
  'business.name': 'Business name', 'business.tagline': 'Tagline', 'contact.whatsapp_number': 'WhatsApp number',
  'contact.phone': 'Phone', 'contact.email': 'Email', 'contact.address': 'Address', 'contact.map_embed_url': 'Google Maps embed URL',
  'social.facebook': 'Facebook URL', 'social.instagram': 'Instagram URL', 'social.tiktok': 'TikTok URL', 'social.youtube': 'YouTube URL',
  'home.hero_title': 'Hero title', 'home.hero_subtitle': 'Hero subtitle', 'home.hero_image': 'Hero image', 'home.hero_button_text': 'Hero button text',
  'about.content': 'About us text', 'seo.meta_description': 'Meta description', 'order.whatsapp_footer_note': 'Note at the end of the order message',
  'inventory.default_low_stock_threshold': 'Default low-stock alert level',
}
const HINTS = { 'contact.whatsapp_number': 'International format without + or spaces, e.g. 94771234567. Orders are sent here.' }

export function SettingsPage() {
  useDocumentTitle('Settings')
  const toast = useToast()
  const { data, loading, error, reload, setData } = useApi(() => adminSettingsService.list(), [])
  const [values, setValues] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (data) setValues(Object.fromEntries(data.map((s) => [s.key, s.value ?? '']))) }, [data])
  const groups = useMemo(() => {
    const g = {}
    for (const s of data || []) (g[s.group] ||= []).push(s)
    return g
  }, [data])
  const changed = (data || []).filter((s) => s.type !== 'IMAGE' && (values[s.key] ?? '') !== (s.value ?? ''))

  const save = async () => {
    setBusy(true)
    try { setData(await adminSettingsService.save(Object.fromEntries(changed.map((s) => [s.key, values[s.key]])))); toast.success('Settings saved') }
    catch (e) { toast.error(e) } finally { setBusy(false) }
  }
  const upload = (key) => {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp'
    input.onchange = async () => { try { setData(await adminSettingsService.image(key, input.files[0])); toast.success('Image updated') } catch (e) { toast.error(e) } }
    input.click()
  }

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading) return <Skeleton className="h-96 rounded-xl" />
  return (
    <div className="pb-24">
      <PageHeader title="Website settings" subtitle="Contact details, WhatsApp number and homepage content." />
      <div className="space-y-5">
        {Object.entries(groups).map(([g, list]) => (
          <Card key={g} className="p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold">{GROUP_LABELS[g] || g}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {list.map((s) => {
                const label = LABELS[s.key] || s.key
                if (s.type === 'IMAGE') return (
                  <div key={s.key} className="sm:col-span-2">
                    <p className="mb-1.5 text-sm font-medium">{label}</p>
                    <div className="flex items-center gap-4">
                      {s.value ? <img src={s.value} alt="" className="h-20 w-32 rounded-lg object-cover ring-1 ring-line" /> : <div className="h-20 w-32 rounded-lg bg-mist" />}
                      <Button variant="secondary" size="sm" icon={ImageUp} onClick={() => upload(s.key)}>Upload</Button>
                    </div>
                  </div>
                )
                if (s.type === 'BOOLEAN') return <Toggle key={s.key} label={label} checked={values[s.key] === 'true'} onChange={(v) => setValues({ ...values, [s.key]: String(v) })} />
                if (s.type === 'LONG_TEXT') return <Textarea key={s.key} className="sm:col-span-2" label={label} rows={3} value={values[s.key] ?? ''} onChange={(e) => setValues({ ...values, [s.key]: e.target.value })} />
                return <Input key={s.key} label={label} hint={HINTS[s.key] || (s.isPublic ? undefined : 'Not shown on the website')} value={values[s.key] ?? ''}
                  inputMode={s.type === 'PHONE' || s.type === 'NUMBER' ? 'numeric' : undefined} onChange={(e) => setValues({ ...values, [s.key]: e.target.value })} />
              })}
            </div>
          </Card>
        ))}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-[1800px] items-center justify-end gap-3 px-4 py-3 sm:px-6">
          {changed.length > 0 && <span className="mr-auto text-sm text-warning">{changed.length} unsaved change(s)</span>}
          <Button onClick={save} loading={busy} disabled={!changed.length}>Save settings</Button>
        </div>
      </div>
    </div>
  )
}

// ================================================================== Own profile
export function AdminProfilePage() {
  useDocumentTitle('My profile')
  const toast = useToast()
  const { user, setUser } = useAuth()
  const { data, loading } = useApi(() => adminUserService.me(), [])
  const [p, setP] = useState({ fullName: '', phone: '' })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [busy, setBusy] = useState('')
  useEffect(() => { if (data) setP({ fullName: data.fullName, phone: (data.phone || '').replace(/^\+94/, '0') }) }, [data])
  if (loading) return <Skeleton className="h-64 rounded-xl" />
  return (
    <div className="max-w-3xl">
      <PageHeader title="My profile" subtitle={data?.email} />
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h2 className="font-semibold">Details</h2>
          <Input label="Full name" value={p.fullName} onChange={(e) => setP({ ...p, fullName: e.target.value })} />
          <Input label="Mobile number" type="tel" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
          <Button loading={busy === 'p'} onClick={async () => {
            setBusy('p')
            try { const r = await adminUserService.updateMe(p); setUser({ ...user, fullName: r.fullName }); toast.success('Profile saved') } catch (e) { toast.error(e) } finally { setBusy('') }
          }}>Save</Button>
        </Card>
        <Card className="space-y-4 p-5">
          <h2 className="font-semibold">Change password</h2>
          <Input label="Current password" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          <Input label="New password" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} hint="8+ characters with a letter and a number." />
          <Input label="Confirm new password" type="password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} />
          <Button variant="secondary" loading={busy === 'pw'} onClick={async () => {
            setBusy('pw')
            try { await adminUserService.changePassword(pw); setPw({ currentPassword: '', newPassword: '', confirmPassword: '' }); toast.success('Password changed') } catch (e) { toast.error(e) } finally { setBusy('') }
          }}>Change password</Button>
        </Card>
      </div>
    </div>
  )
}
