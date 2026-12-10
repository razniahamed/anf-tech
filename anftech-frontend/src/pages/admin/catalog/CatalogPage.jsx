import { useState } from 'react'
import { NavLink, useParams } from 'react-router'
import { ImageUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Checkbox, EmptyState, ErrorState, IconButton, Input, Modal, PageHeader, Select, Textarea, Toggle, useConfirm } from '../../../components/ui'
import { CascadingCatalogSelect, DataTable } from '../../../components/admin'
import { useAuth, useToast } from '../../../context/AppProviders'
import { useApi, useDocumentTitle } from '../../../hooks'
import { taxonomyService } from '../../../services/admin/adminService'
import { fieldMap } from '../../../services/apiClient'
import { cx } from '../../../utils'

const TABS = [
  ['languages', 'Mediums'], ['grades', 'Grades'], ['subjects', 'Subjects'], ['assignments', 'Subject assignments'],
  ['terms', 'Terms'], ['units', 'Units'], ['types', 'Product types'],
]

function ActiveToggle({ row, resource, onChange }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <button disabled={busy} onClick={async (e) => {
      e.stopPropagation(); setBusy(true)
      try { onChange(await taxonomyService.setActive(resource, row.id, !row.active)); toast.success(row.active ? 'Hidden from website' : 'Shown on website') }
      catch (err) { toast.error(err) } finally { setBusy(false) }
    }}>
      <Badge className={row.active ? 'bg-green-50 text-success' : 'bg-gray-100 text-muted'}>{row.active ? 'Visible' : 'Hidden'}</Badge>
    </button>
  )
}

// ------------------------------------------------------------------ languages / grades / subjects / terms
function TaxonomyTab({ resource, noun, fields = [], canCreate = true, canDelete = true, image = false }) {
  const toast = useToast()
  const [confirm, dialog] = useConfirm()
  const [q, setQ] = useState('')
  const { data, loading, error, reload, setData } = useApi(() => taxonomyService.list(resource, resource === 'subjects' ? { q } : undefined), [resource, q])
  const [edit, setEdit] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const replace = (row) => setData((list) => list.map((x) => (x.id === row.id ? row : x)))

  const save = async () => {
    setBusy(true); setErrors({})
    try {
      const body = { name: edit.name, slug: edit.slug || null, nativeName: edit.nativeName || null, description: edit.description || null,
        displayOrder: edit.displayOrder === '' ? null : Number(edit.displayOrder), active: edit.active, popular: edit.popular }
      const row = edit.id ? await taxonomyService.update(resource, edit.id, body) : await taxonomyService.create(resource, body)
      if (edit.id) replace(row); else setData((l) => [...l, row])
      toast.success(`${noun} saved`)
      setEdit(null)
    } catch (err) { setErrors(fieldMap(err)); toast.error(err) } finally { setBusy(false) }
  }
  const remove = async (row) => {
    if (!(await confirm({ title: `Delete ${row.name}?`, message: 'This cannot be undone.', danger: true, confirmLabel: 'Delete' }))) return
    try { await taxonomyService.remove(resource, row.id); setData((l) => l.filter((x) => x.id !== row.id)); toast.success('Deleted') }
    catch (err) { toast.error(err) }
  }
  const upload = (row) => {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp'
    input.onchange = async () => {
      try { replace(await taxonomyService.image(resource, row.id, input.files[0])); toast.success('Image updated') } catch (err) { toast.error(err) }
    }
    input.click()
  }

  if (error) return <ErrorState error={error} onRetry={reload} />
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {resource === 'subjects' ? <Input aria-label="Search subjects" placeholder="Search subjects…" value={q} onChange={(e) => setQ(e.target.value)} className="w-full sm:w-72" /> : <span />}
        {canCreate && <Button icon={Plus} onClick={() => { setErrors({}); setEdit({ name: '', slug: '', nativeName: '', description: '', displayOrder: '', active: true, popular: false }) }}>Add {noun.toLowerCase()}</Button>}
      </div>
      <DataTable loading={loading} rows={data}
        empty={<EmptyState title={`No ${noun.toLowerCase()}s yet`} />}
        columns={[
          { key: 'name', header: 'Name', render: (r) => (
            <span className="flex items-center gap-3">
              {image && (r.imageUrl ? <img src={r.imageUrl} alt="" className="size-8 rounded object-cover" /> : <span className="size-8 rounded bg-mist" />)}
              <span><b>{r.name}</b>{r.nativeName && <span className="block text-xs text-muted">{r.nativeName}</span>}</span>
              {r.popular && <Badge className="bg-brand-50 text-brand">Popular</Badge>}
            </span>) },
          { key: 'slug', header: 'URL name', render: (r) => <code className="text-xs text-muted">{r.slug}</code> },
          { key: 'displayOrder', header: 'Order', className: 'md:w-20' },
          { key: 'usageCount', header: 'Used by', className: 'md:w-24' },
          { key: 'active', header: 'Website', render: (r) => <ActiveToggle row={r} resource={resource} onChange={replace} /> },
          { key: 'actions', header: '', className: 'md:w-36 md:text-right', render: (r) => (
            <span className="inline-flex gap-1">
              {image && <IconButton label="Upload image" icon={ImageUp} onClick={() => upload(r)} />}
              <IconButton label="Edit" icon={Pencil} onClick={() => { setErrors({}); setEdit({ ...r, displayOrder: r.displayOrder ?? '' }) }} />
              {canDelete && <IconButton label={r.usageCount ? 'In use – hide it instead' : 'Delete'} icon={Trash2} disabled={r.usageCount > 0}
                className="hover:text-danger" onClick={() => remove(r)} />}
            </span>) },
        ]} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit ${noun.toLowerCase()}` : `Add ${noun.toLowerCase()}`}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
        {edit && (
          <div className="space-y-4">
            <Input label="Name" required value={edit.name} error={errors.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            {fields.includes('nativeName') && <Input label="Native name" value={edit.nativeName || ''} onChange={(e) => setEdit({ ...edit, nativeName: e.target.value })} hint="E.g. தமிழ் மொழிமூலம்" />}
            {fields.includes('slug') && <Input label="URL name" value={edit.slug || ''} error={errors.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} hint="Leave blank to create it from the name." />}
            {fields.includes('description') && <Textarea label="Description" rows={2} value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />}
            <Input label="Display order" inputMode="numeric" value={edit.displayOrder} error={errors.displayOrder} onChange={(e) => setEdit({ ...edit, displayOrder: e.target.value.replace(/\D/g, '') })} hint="Lower numbers appear first." />
            {fields.includes('popular') && <Toggle label="Popular subject" description="Shown on the homepage." checked={!!edit.popular} onChange={(v) => setEdit({ ...edit, popular: v })} />}
            <Toggle label="Show on website" checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} />
          </div>
        )}
      </Modal>
      {dialog}
    </>
  )
}

// ------------------------------------------------------------------ subject assignments
function AssignmentsTab() {
  const toast = useToast()
  const [confirm, dialog] = useConfirm()
  const langs = useApi(() => taxonomyService.list('languages'), [])
  const grades = useApi(() => taxonomyService.list('grades'), [])
  const subjects = useApi(() => taxonomyService.list('subjects'), [])
  const [filter, setFilter] = useState({ languageId: '', gradeId: '' })
  const { data, loading, error, reload, setData } = useApi(() => taxonomyService.list('subject-offerings', filter), [filter.languageId, filter.gradeId])
  const [bulk, setBulk] = useState(null)
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const replace = (row) => setData((l) => l.map((x) => (x.id === row.id ? row : x)))

  const saveBulk = async () => {
    if (!bulk.languageId || !bulk.gradeIds.length || !bulk.subjectIds.length) return toast.error('Choose a medium, at least one grade and one subject.')
    setBusy(true)
    try {
      const r = await taxonomyService.bulkOfferings({ languageId: Number(bulk.languageId), gradeIds: bulk.gradeIds, subjectIds: bulk.subjectIds })
      toast.success(`${r.created} assignment(s) created${r.skippedExisting ? `, ${r.skippedExisting} already existed` : ''}`)
      setBulk(null); reload()
    } catch (err) { toast.error(err) } finally { setBusy(false) }
  }
  const saveEdit = async () => {
    setBusy(true)
    try { replace(await taxonomyService.update('subject-offerings', edit.id, { localName: edit.localName || null, displayOrder: Number(edit.displayOrder) || 0 })); setEdit(null); toast.success('Saved') }
    catch (err) { toast.error(err) } finally { setBusy(false) }
  }
  const remove = async (r) => {
    if (!(await confirm({ title: 'Remove this assignment?', message: `${r.subject.name} will no longer be offered for ${r.language.name} · ${r.grade.name}.`, danger: true, confirmLabel: 'Remove' }))) return
    try { await taxonomyService.remove('subject-offerings', r.id); setData((l) => l.filter((x) => x.id !== r.id)); toast.success('Removed') } catch (err) { toast.error(err) }
  }
  const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

  if (error) return <ErrorState error={error} onRetry={reload} />
  return (
    <>
      <p className="mb-4 text-sm text-muted">Choose which subjects are offered for each medium and grade. Customers only see subjects assigned here.</p>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Select label="Medium" value={filter.languageId} onChange={(e) => setFilter({ ...filter, languageId: e.target.value })} placeholder="All" className="w-44">
          {(langs.data || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </Select>
        <Select label="Grade" value={filter.gradeId} onChange={(e) => setFilter({ ...filter, gradeId: e.target.value })} placeholder="All" className="w-36">
          {(grades.data || []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
        <Button className="ml-auto" icon={Plus} onClick={() => setBulk({ languageId: filter.languageId, gradeIds: filter.gradeId ? [Number(filter.gradeId)] : [], subjectIds: [] })}>Assign subjects</Button>
      </div>
      <DataTable loading={loading} rows={data} empty={<EmptyState title="No subject assignments" message="Assign subjects to a medium and grade to start building the catalogue." />}
        columns={[
          { key: 'language', header: 'Medium', render: (r) => r.language.name },
          { key: 'grade', header: 'Grade', render: (r) => r.grade.name },
          { key: 'subject', header: 'Subject', render: (r) => <span><b>{r.subject.name}</b>{r.localName && <span className="block text-xs text-muted">{r.localName}</span>}</span> },
          { key: 'counts', header: 'Units / products', render: (r) => `${r.unitCount} / ${r.productCount}` },
          { key: 'active', header: 'Website', render: (r) => <ActiveToggle row={r} resource="subject-offerings" onChange={replace} /> },
          { key: 'a', header: '', className: 'md:text-right', render: (r) => (
            <span className="inline-flex gap-1">
              <IconButton label="Edit" icon={Pencil} onClick={() => setEdit({ ...r })} />
              <IconButton label="Remove" icon={Trash2} disabled={r.unitCount + r.productCount > 0} className="hover:text-danger" onClick={() => remove(r)} />
            </span>) },
        ]} />
      <Modal open={!!bulk} onClose={() => setBulk(null)} title="Assign subjects" size="lg"
        footer={<><Button variant="ghost" onClick={() => setBulk(null)}>Cancel</Button><Button onClick={saveBulk} loading={busy}>Create assignments</Button></>}>
        {bulk && (
          <div className="space-y-5">
            <Select label="Medium" required value={bulk.languageId} onChange={(e) => setBulk({ ...bulk, languageId: e.target.value })} placeholder="Choose…">
              {(langs.data || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </Select>
            <div>
              <p className="mb-2 text-sm font-medium">Grades</p>
              <div className="flex flex-wrap gap-2">{(grades.data || []).map((g) => (
                <button key={g.id} type="button" onClick={() => setBulk({ ...bulk, gradeIds: toggle(bulk.gradeIds, g.id) })}
                  className={cx('h-9 rounded-full px-3 text-sm ring-1', bulk.gradeIds.includes(g.id) ? 'bg-brand text-white ring-brand' : 'ring-line')}>{g.name}</button>
              ))}</div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Subjects</p>
              <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">{(subjects.data || []).map((s) => (
                <Checkbox key={s.id} label={s.name} checked={bulk.subjectIds.includes(s.id)} onChange={() => setBulk({ ...bulk, subjectIds: toggle(bulk.subjectIds, s.id) })} />
              ))}</div>
            </div>
            <p className="text-xs text-muted">{bulk.gradeIds.length * bulk.subjectIds.length} combination(s). Existing ones are skipped.</p>
          </div>
        )}
      </Modal>
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit assignment"
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={saveEdit} loading={busy}>Save</Button></>}>
        {edit && <div className="space-y-4">
          <p className="text-sm">{edit.language.name} · {edit.grade.name} · <b>{edit.subject.name}</b></p>
          <Input label="Local subject name" value={edit.localName || ''} onChange={(e) => setEdit({ ...edit, localName: e.target.value })} hint="Shown under the subject, e.g. கணிதம்" />
          <Input label="Display order" inputMode="numeric" value={edit.displayOrder} onChange={(e) => setEdit({ ...edit, displayOrder: e.target.value.replace(/\D/g, '') })} />
        </div>}
      </Modal>
      {dialog}
    </>
  )
}

// ------------------------------------------------------------------ units
function UnitsTab() {
  const toast = useToast()
  const [confirm, dialog] = useConfirm()
  const [scope, setScope] = useState({ languageId: null, gradeId: null, subjectId: null, termId: null })
  const { data, loading, error, reload, setData } = useApi(() => taxonomyService.list('units', scope), [scope.languageId, scope.gradeId, scope.subjectId, scope.termId])
  const [edit, setEdit] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const ready = scope.languageId && scope.gradeId && scope.subjectId && scope.termId

  const save = async () => {
    setBusy(true); setErrors({})
    const body = { ...scope, unitNumber: Number(edit.unitNumber), title: edit.title, description: edit.description || null, displayOrder: edit.displayOrder === '' ? null : Number(edit.displayOrder), active: edit.active }
    try {
      const row = edit.id ? await taxonomyService.update('units', edit.id, body) : await taxonomyService.create('units', body)
      setData((l) => (edit.id ? l.map((x) => (x.id === row.id ? row : x)) : [...l, row].sort((a, b) => a.unitNumber - b.unitNumber)))
      toast.success('Unit saved'); setEdit(null)
    } catch (err) { setErrors(fieldMap(err)); toast.error(err) } finally { setBusy(false) }
  }
  const remove = async (r) => {
    if (!(await confirm({ title: `Delete unit ${r.unitNumber}?`, message: 'This cannot be undone.', danger: true, confirmLabel: 'Delete' }))) return
    try { await taxonomyService.remove('units', r.id); setData((l) => l.filter((x) => x.id !== r.id)); toast.success('Deleted') } catch (err) { toast.error(err) }
  }
  const next = (data || []).reduce((m, u) => Math.max(m, u.unitNumber), 0) + 1

  return (
    <>
      <div className="mb-4 rounded-xl bg-surface p-4 ring-1 ring-line">
        <CascadingCatalogSelect value={scope} onChange={setScope} withUnit={false} required={false} allowAll />
      </div>
      <div className="mb-4 flex justify-end">
        <Button icon={Plus} disabled={!ready} title={ready ? undefined : 'Choose medium, grade, subject and term first'}
          onClick={() => { setErrors({}); setEdit({ unitNumber: next, title: `Unit ${String(next).padStart(2, '0')}`, description: '', displayOrder: '', active: true }) }}>Add unit</Button>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : (
        <DataTable loading={loading} rows={data} empty={<EmptyState title="No units" message={ready ? 'Add the first unit for this subject and term.' : 'Choose a subject and term to add units.'} />}
          columns={[
            { key: 'unitNumber', header: 'No.', className: 'md:w-16', render: (r) => <b>{String(r.unitNumber).padStart(2, '0')}</b> },
            { key: 'title', header: 'Title' },
            { key: 'scope', header: 'Subject / term', render: (r) => <span className="text-xs text-muted">{r.language.name} · {r.grade.name} · {r.subject.name} · {r.term.name}</span> },
            { key: 'usageCount', header: 'Products' },
            { key: 'active', header: 'Website', render: (r) => <ActiveToggle row={r} resource="units" onChange={(row) => setData((l) => l.map((x) => (x.id === row.id ? row : x)))} /> },
            { key: 'a', header: '', className: 'md:text-right', render: (r) => (
              <span className="inline-flex gap-1">
                <IconButton label="Edit" icon={Pencil} onClick={() => {
                  setScope({ languageId: r.language.id, gradeId: r.grade.id, subjectId: r.subject.id, termId: r.term.id })
                  setErrors({}); setEdit({ ...r, displayOrder: r.displayOrder })
                }} />
                <IconButton label="Delete" icon={Trash2} disabled={r.usageCount > 0} className="hover:text-danger" onClick={() => remove(r)} />
              </span>) },
          ]} />
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit unit' : 'Add unit'}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
        {edit && <div className="space-y-4">
          <Input label="Unit number" required inputMode="numeric" value={edit.unitNumber} error={errors.unitNumber} onChange={(e) => setEdit({ ...edit, unitNumber: e.target.value.replace(/\D/g, '') })} />
          <Input label="Title" required value={edit.title} error={errors.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
          <Textarea label="Description" rows={2} value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
          <Toggle label="Show on website" checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} />
        </div>}
      </Modal>
      {dialog}
    </>
  )
}

// ------------------------------------------------------------------ product types
function TypesTab() {
  const { isSuperAdmin } = useAuth()
  const toast = useToast()
  const { data, loading, error, reload, setData } = useApi(() => taxonomyService.list('product-types'), [])
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    try {
      const body = { name: edit.name, slug: edit.slug || null, category: edit.category, displayOrder: Number(edit.displayOrder) || 0, active: edit.active }
      const row = edit.id ? await taxonomyService.update('product-types', edit.id, body) : await taxonomyService.create('product-types', body)
      setData((l) => (edit.id ? l.map((x) => (x.id === row.id ? row : x)) : [...l, row])); setEdit(null); toast.success('Saved')
    } catch (err) { toast.error(err) } finally { setBusy(false) }
  }
  if (error) return <ErrorState error={error} onRetry={reload} />
  return (
    <>
      {isSuperAdmin ? <div className="mb-4 flex justify-end"><Button icon={Plus} onClick={() => setEdit({ name: '', slug: '', category: 'PAPER', displayOrder: 0, active: true })}>Add type</Button></div>
        : <p className="mb-4 text-sm text-muted">Only a Super Admin can change product types.</p>}
      <DataTable loading={loading} rows={data} empty={<EmptyState title="No product types" />}
        columns={[
          { key: 'name', header: 'Name', render: (r) => <b>{r.name}</b> },
          { key: 'category', header: 'Category' },
          { key: 'usageCount', header: 'Products' },
          { key: 'active', header: 'Website', render: (r) => <Badge className={r.active ? 'bg-green-50 text-success' : 'bg-gray-100 text-muted'}>{r.active ? 'Visible' : 'Hidden'}</Badge> },
          { key: 'a', header: '', className: 'md:text-right', render: (r) => isSuperAdmin && <IconButton label="Edit" icon={Pencil} onClick={() => setEdit({ ...r })} /> },
        ]} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit product type' : 'Add product type'}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
        {edit && <div className="space-y-4">
          <Input label="Name" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          <Select label="Category" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>
            <option value="BOOK">Book</option><option value="PAPER">Paper</option><option value="OTHER">Other</option>
          </Select>
          <Input label="Display order" inputMode="numeric" value={edit.displayOrder} onChange={(e) => setEdit({ ...edit, displayOrder: e.target.value.replace(/\D/g, '') })} />
          <Toggle label="Show on website" checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} />
        </div>}
      </Modal>
    </>
  )
}

export default function CatalogPage() {
  const { tab = 'languages' } = useParams()
  useDocumentTitle('Catalogue')
  const body = {
    languages: <TaxonomyTab key="l" resource="languages" noun="Medium" image fields={['nativeName', 'slug', 'description']} />,
    grades: <TaxonomyTab key="g" resource="grades" noun="Grade" fields={['slug']} />,
    subjects: <TaxonomyTab key="s" resource="subjects" noun="Subject" image fields={['slug', 'description', 'popular']} />,
    assignments: <AssignmentsTab />,
    terms: <TaxonomyTab key="t" resource="terms" noun="Term" canCreate={false} canDelete={false} />,
    units: <UnitsTab />,
    types: <TypesTab />,
  }[tab] || null
  return (
    <div>
      <PageHeader title="Catalogue" subtitle="Mediums, grades, subjects, terms and units that organise the website." />
      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-line" aria-label="Catalogue sections">
        {TABS.map(([k, l]) => (
          <NavLink key={k} to={`/admin/catalog/${k}`}
            className={({ isActive }) => cx('-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium', isActive ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink')}>
            {l}
          </NavLink>
        ))}
      </nav>
      {body}
    </div>
  )
}
