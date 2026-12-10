import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Check, ExternalLink } from 'lucide-react'
import { Button, Card, ErrorState, Input, PageHeader, Select, Skeleton, Textarea, Toggle, useConfirm } from '../../../components/ui'
import { CascadingCatalogSelect, ImageUploader } from '../../../components/admin'
import { useToast } from '../../../context/AppProviders'
import { useApi, useDocumentTitle } from '../../../hooks'
import { adminProductService, taxonomyService } from '../../../services/admin/adminService'
import { fieldMap } from '../../../services/apiClient'
import { paths } from '../../../routes/paths'

const EMPTY = {
  productTypeId: '', languageId: null, gradeId: null, subjectId: null, termId: null, unitId: null,
  name: '', slug: '', author: '', publisher: '', shortDescription: '', description: '',
  price: '', initialStock: '0', lowStockThreshold: '', active: true, featured: false,
}

function Section({ n, title, children, hint }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><span className="flex size-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{n}</span>{title}</h2>
      {hint && <p className="mb-4 text-sm text-muted">{hint}</p>}
      <div className={hint ? '' : 'mt-4'}>{children}</div>
    </Card>
  )
}

export default function ProductFormPage() {
  const { id } = useParams()
  const isNew = !id
  useDocumentTitle(isNew ? 'Add product' : 'Edit product')
  const navigate = useNavigate()
  const toast = useToast()
  const [confirm, dialog] = useConfirm()
  const types = useApi(() => taxonomyService.list('product-types'), [])
  const existing = useApi(() => adminProductService.get(id), [id], { enabled: !isNew })
  const [f, setF] = useState(EMPTY)
  const [images, setImages] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [dirty, setDirty] = useState(false)
  const allowNav = useRef(false)

  useEffect(() => {
    const p = existing.data
    if (!p) return
    setF({
      ...EMPTY, ...p, productTypeId: p.productTypeId, price: String(p.price), lowStockThreshold: String(p.lowStockThreshold),
      author: p.author || '', publisher: p.publisher || '', shortDescription: p.shortDescription || '', description: p.description || '',
    })
    setImages(p.images)
    setDirty(false)
  }, [existing.data])

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !allowNav.current && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    confirm({ title: 'Leave without saving?', message: 'Your changes to this product will be lost.', confirmLabel: 'Leave', danger: true })
      .then((ok) => (ok ? blocker.proceed() : blocker.reset()))
  }, [blocker, confirm])
  useEffect(() => {
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const set = (patch) => { setF((cur) => ({ ...cur, ...patch })); setDirty(true) }
  const txt = (k) => (e) => set({ [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!f.productTypeId) errs.productTypeId = 'Choose a type.'
    if (!f.languageId) errs.languageId = 'Choose a medium.'
    if (!f.gradeId) errs.gradeId = 'Choose a grade.'
    if (!f.subjectId) errs.subjectId = 'Choose a subject.'
    if (f.name.trim().length < 3) errs.name = 'Enter a name (at least 3 characters).'
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(f.price)) errs.price = 'Enter a price, e.g. 350 or 350.00'
    setErrors(errs)
    if (Object.keys(errs).length) { toast.error('Please correct the highlighted fields.'); return }
    setSaving(true)
    const body = {
      productTypeId: Number(f.productTypeId), languageId: f.languageId, gradeId: f.gradeId, subjectId: f.subjectId,
      termId: f.termId || null, unitId: f.unitId || null, name: f.name, slug: f.slug || null,
      author: f.author || null, publisher: f.publisher || null, shortDescription: f.shortDescription || null, description: f.description || null,
      price: Number(f.price), lowStockThreshold: f.lowStockThreshold === '' ? null : Number(f.lowStockThreshold),
      active: f.active, featured: f.featured,
    }
    try {
      if (isNew) {
        const r = await adminProductService.create({ ...body, initialStock: Number(f.initialStock || 0) })
        setDirty(false)
        allowNav.current = true
        toast.success('Product created – now add images')
        navigate(paths.admin.product(r.id), { replace: true })
      } else {
        const p = await adminProductService.update(id, { ...body, version: f.version })
        setF((cur) => ({ ...cur, version: p.version, slug: p.slug }))
        setDirty(false); setSaved(true); setTimeout(() => setSaved(false), 1500)
        toast.success('Product saved')
      }
    } catch (err) {
      setErrors(fieldMap(err))
      toast.error(err)
    } finally { setSaving(false) }
  }

  const upload = async (files, onProgress) => {
    try { setImages(await adminProductService.uploadImages(id, files, onProgress)); toast.success('Images uploaded') } catch (e) { toast.error(e) }
  }
  const delImage = async (im) => {
    if (!(await confirm({ title: 'Delete image?', message: 'The image file will be removed.', danger: true, confirmLabel: 'Delete' }))) return
    try { setImages(await adminProductService.deleteImage(id, im.id)) } catch (e) { toast.error(e) }
  }
  const cover = async (im) => { try { setImages(await adminProductService.setCover(id, im.id)) } catch (e) { toast.error(e) } }

  if (existing.error) return <ErrorState error={existing.error} onRetry={existing.reload} />
  if (!isNew && existing.loading) return <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>

  return (
    <form onSubmit={save} noValidate className="pb-24">
      <Link to={paths.admin.products} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" />Products</Link>
      <PageHeader title={isNew ? 'Add product' : f.name || 'Edit product'}
        actions={!isNew && f.slug && <Button as="a" href={paths.product(f.slug)} target="_blank" variant="secondary" size="sm" icon={ExternalLink}>View on website</Button>} />
      <div className="space-y-5">
        <Section n={1} title="Classification" hint="Where customers will find this product. Term and unit are optional.">
          <Select label="Product type" required value={f.productTypeId} error={errors.productTypeId} placeholder="Choose…" className="mb-4 sm:w-80"
            onChange={(e) => set({ productTypeId: e.target.value })}>
            {(types.data || []).filter((t) => t.active || String(t.id) === String(f.productTypeId)).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <CascadingCatalogSelect value={{ languageId: f.languageId, gradeId: f.gradeId, subjectId: f.subjectId, termId: f.termId, unitId: f.unitId }}
            onChange={(v) => set(v)} errors={errors} />
        </Section>
        <Section n={2} title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input className="sm:col-span-2" label="Name" required value={f.name} error={errors.name} onChange={txt('name')}
              hint="E.g. Grade 10 Mathematics – Unit 01 Practice Papers (Tamil Medium)" maxLength={200} />
            <Input label="Author" value={f.author} onChange={txt('author')} />
            <Input label="Publisher" value={f.publisher} onChange={txt('publisher')} />
            {!isNew && <Input className="sm:col-span-2" label="URL name" value={f.slug} error={errors.slug} onChange={txt('slug')} hint="Changing it breaks links that were shared before." />}
            <Textarea className="sm:col-span-2" label="Short description" rows={2} value={f.shortDescription} onChange={txt('shortDescription')} maxLength={300} hint="Shown on product cards (max 300 characters)." />
            <Textarea className="sm:col-span-2" label="Full description" rows={6} value={f.description} onChange={txt('description')} maxLength={5000} />
          </div>
        </Section>
        <Section n={3} title="Price & stock">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Price (Rs.)" required inputMode="decimal" value={f.price} error={errors.price} onChange={(e) => set({ price: e.target.value.replace(/[^\d.]/g, '') })} />
            {isNew ? <Input label="Initial stock" inputMode="numeric" value={f.initialStock} onChange={(e) => set({ initialStock: e.target.value.replace(/\D/g, '') })} />
              : <Input label="Current stock" value={f.stockQuantity} disabled hint="Change stock from Inventory (keeps a history)." />}
            <Input label="Low-stock alert at" inputMode="numeric" value={f.lowStockThreshold} placeholder="5" onChange={(e) => set({ lowStockThreshold: e.target.value.replace(/\D/g, '') })} hint="Warn when stock is at or below this." />
          </div>
        </Section>
        <Section n={4} title="Images" hint={isNew ? 'Save the product first, then add images.' : 'The cover image is shown on product cards.'}>
          <ImageUploader images={images} disabled={isNew} onUpload={upload} onDelete={delImage} onCover={cover} />
        </Section>
        <Section n={5} title="Visibility">
          <div className="max-w-md space-y-4">
            <Toggle label="Show on website" description="Hidden products can't be found or ordered." checked={f.active} onChange={(v) => set({ active: v })} />
            <Toggle label="Featured" description="Show in the Featured section on the homepage." checked={f.featured} onChange={(v) => set({ featured: v })} />
          </div>
        </Section>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-[1800px] items-center justify-end gap-2 px-4 py-3 sm:px-6">
          {dirty && <span className="mr-auto text-sm text-warning">Unsaved changes</span>}
          <Button type="button" variant="ghost" onClick={() => navigate(paths.admin.products)}>Cancel</Button>
          <Button type="submit" loading={saving} icon={saved ? Check : undefined} className={saved ? 'bg-success hover:bg-success' : ''}>{saved ? 'Saved' : isNew ? 'Create product' : 'Save changes'}</Button>
        </div>
      </div>
      {dialog}
    </form>
  )
}
