/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ImagePlus, Search, Star, Trash2 } from 'lucide-react'
import { Button, Card, IconButton, Input, Modal, Select, Skeleton, Textarea } from '../ui'
import { AnimatedNumber } from '../motion'
import { useToast } from '../../context/AppProviders'
import { useApi, useDebounce } from '../../hooks'
import { inventoryService, taxonomyService } from '../../services/admin/adminService'
import { cx, formatDateTime } from '../../utils'

export function StatCard({ label, value, icon: Icon, tone = 'brand', to }) {
  const tones = { brand: 'bg-brand-50 text-brand', warn: 'bg-amber-50 text-warning', danger: 'bg-red-50 text-danger', ok: 'bg-green-50 text-success' }
  const Body = (
    <Card className="flex items-center gap-4 p-4 transition hover:shadow-lift">
      {Icon && <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-xl', tones[tone])}><Icon className="size-5" /></span>}
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-muted">{label}</p>
        <p className="text-2xl font-bold"><AnimatedNumber value={Number(value || 0)} /></p>
      </div>
    </Card>
  )
  return to ? <Link to={to}>{Body}</Link> : Body
}

/** Table that becomes stacked cards on mobile. columns: [{ key, header, render, className }] */
export function DataTable({ columns, rows, loading, empty, rowKey = 'id', onRowClick, highlight }) {
  if (loading) {
    return <Card className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</Card>
  }
  if (!rows?.length) return <Card>{empty}</Card>
  return (
    <Card className="overflow-hidden">
      <table className="w-full text-sm">
        <thead className="hidden bg-mist text-left text-xs font-semibold uppercase tracking-wide text-muted md:table-header-group">
          <tr>{columns.map((c) => <th key={c.key} className={cx('px-4 py-3', c.className)}>{c.header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <motion.tr key={r[rowKey]} onClick={onRowClick ? () => onRowClick(r) : undefined}
              initial={highlight === r[rowKey] ? { backgroundColor: '#EEF2FE' } : false} animate={{ backgroundColor: 'rgba(255,255,255,0)' }}
              transition={{ duration: 0.8 }}
              className={cx('block p-3 md:table-row md:p-0', onRowClick && 'cursor-pointer hover:bg-mist/70')}>
              {columns.map((c) => (
                <td key={c.key} className={cx('flex items-center justify-between gap-3 py-1 md:table-cell md:px-4 md:py-3', c.className)}>
                  <span className="text-xs font-semibold text-muted md:hidden">{c.header}</span>
                  <span className="min-w-0 text-right md:text-left">{c.render ? c.render(r) : r[c.key]}</span>
                </td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

export function TableSearch({ value, onChange, placeholder = 'Search…' }) {
  const [v, setV] = useState(value || '')
  const d = useDebounce(v, 300)
  const ref = useRef(null)
  useEffect(() => { if ((value || '') !== d) onChange(d) }, [d]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e) => { if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) { e.preventDefault(); ref.current?.focus() } }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [])
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input ref={ref} type="search" value={v} onChange={(e) => setV(e.target.value)} placeholder={`${placeholder}  ( / )`}
        className="h-11 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-brand-bright focus:outline-none focus:ring-2 focus:ring-brand-bright/25" />
    </div>
  )
}

/** Medium → Grade → Subject (→ Term → Unit) dropdowns; each enabled only after the previous one. */
export function CascadingCatalogSelect({ value, onChange, withTerm = true, withUnit = true, errors = {}, required = true, allowAll = false }) {
  const langs = useApi(() => taxonomyService.list('languages'), [])
  const grades = useApi(() => taxonomyService.list('grades'), [])
  const offerings = useApi(() => taxonomyService.list('subject-offerings', { languageId: value.languageId, gradeId: value.gradeId }),
    [value.languageId, value.gradeId], { enabled: !!(value.languageId && value.gradeId) })
  const terms = useApi(() => taxonomyService.list('terms'), [], { enabled: withTerm })
  const units = useApi(() => taxonomyService.list('units', value),
    [value.languageId, value.gradeId, value.subjectId, value.termId], { enabled: withUnit && !!(value.subjectId && value.termId) })
  const set = (patch) => onChange({ ...value, ...patch })
  const n = (v) => (v ? Number(v) : null)
  const ph = allowAll ? 'All' : 'Choose…'
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Select label="Medium" required={required} value={value.languageId || ''} error={errors.languageId} placeholder={ph}
        onChange={(e) => set({ languageId: n(e.target.value), subjectId: null, unitId: null })}>
        {(langs.data || []).map((l) => <option key={l.id} value={l.id}>{l.name}{l.active ? '' : ' (hidden)'}</option>)}
      </Select>
      <Select label="Grade" required={required} value={value.gradeId || ''} error={errors.gradeId} disabled={!value.languageId} placeholder={ph}
        onChange={(e) => set({ gradeId: n(e.target.value), subjectId: null, unitId: null })}>
        {(grades.data || []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </Select>
      <Select label="Subject" required={required} value={value.subjectId || ''} error={errors.subjectId} disabled={!value.gradeId} placeholder={ph}
        hint={value.gradeId && offerings.data?.length === 0 ? 'No subjects assigned to this medium + grade yet (Catalogue → Subject assignments).' : undefined}
        onChange={(e) => set({ subjectId: n(e.target.value), unitId: null })}>
        {(offerings.data || []).map((o) => <option key={o.subject.id} value={o.subject.id}>{o.subject.name}</option>)}
      </Select>
      {withTerm && (
        <Select label="Term" value={value.termId || ''} disabled={!value.subjectId} placeholder={allowAll ? 'All' : 'No term (general)'}
          onChange={(e) => set({ termId: n(e.target.value), unitId: null })}>
          {(terms.data || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
      )}
      {withUnit && (
        <Select label="Unit" value={value.unitId || ''} disabled={!value.termId} placeholder={allowAll ? 'All' : 'No unit'} error={errors.unitId}
          hint={value.termId && units.data?.length === 0 ? 'No units yet – add one under Catalogue → Units.' : undefined}
          onChange={(e) => set({ unitId: n(e.target.value) })}>
          {(units.data || []).map((u) => <option key={u.id} value={u.id}>Unit {String(u.unitNumber).padStart(2, '0')} – {u.title}</option>)}
        </Select>
      )}
    </div>
  )
}

export function StockAdjustModal({ product, open, onClose, onDone }) {
  const toast = useToast()
  const [type, setType] = useState('RESTOCK')
  const [qty, setQty] = useState('')
  const [direction, setDirection] = useState('add')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const history = useApi(() => inventoryService.history(product.productId ?? product.id), [product?.id, product?.productId, open], { enabled: open && !!product })
  useEffect(() => { if (open) { setType('RESTOCK'); setQty(''); setNote(''); setDirection('add') } }, [open])
  if (!product) return null
  const n = parseInt(qty, 10) || 0
  const change = type === 'RESTOCK' ? n : direction === 'add' ? n : -n
  const current = product.stockQuantity
  const submit = async () => {
    if (!n) return toast.error('Enter a quantity.')
    if (type === 'ADJUSTMENT' && !note.trim()) return toast.error('Please give a reason for this adjustment.')
    setBusy(true)
    try {
      const r = await inventoryService.adjust(product.productId ?? product.id, { type, quantityChange: change, note: note || null })
      toast.success(`Stock updated to ${r.stockQuantity}`)
      onDone?.(r)
      onClose()
    } catch (e) { toast.error(e) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title="Update stock" footer={<>
      <Button variant="ghost" onClick={onClose}>Cancel</Button>
      <Button onClick={submit} loading={busy}>Save</Button>
    </>}>
      <p className="font-semibold">{product.name}</p>
      <p className="mb-4 text-sm text-muted">Current stock: <b className="tabular text-ink">{current}</b>{n ? <> → new stock <b className="tabular text-ink">{Math.max(0, current + change)}</b></> : null}</p>
      <div className="mb-4 grid grid-cols-2 gap-2">
        {[['RESTOCK', 'Restock (add)'], ['ADJUSTMENT', 'Correction']].map(([v, l]) => (
          <button key={v} onClick={() => setType(v)} className={cx('h-11 rounded-lg text-sm font-semibold ring-1', type === v ? 'bg-brand text-white ring-brand' : 'ring-line hover:bg-mist')}>{l}</button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {type === 'ADJUSTMENT' && (
          <Select label="Direction" value={direction} onChange={(e) => setDirection(e.target.value)}>
            <option value="add">Add stock</option><option value="remove">Remove stock (damaged / lost / count fix)</option>
          </Select>
        )}
        <Input label="Quantity" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} required />
      </div>
      <Textarea className="mt-4" label={type === 'ADJUSTMENT' ? 'Reason' : 'Note'} required={type === 'ADJUSTMENT'} rows={2} value={note}
        onChange={(e) => setNote(e.target.value)} placeholder={type === 'RESTOCK' ? 'E.g. new print batch' : 'E.g. 2 copies damaged'} />
      {history.data?.content?.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-sm font-semibold">Recent stock history</h3>
          <ul className="max-h-48 divide-y divide-line overflow-y-auto rounded-lg ring-1 ring-line text-xs">
            {history.data.content.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 px-3 py-2">
                <span><b className={t.quantityChange > 0 ? 'text-success' : 'text-danger'}>{t.quantityChange > 0 ? '+' : ''}{t.quantityChange}</b> {t.type.replace(/_/g, ' ').toLowerCase()} {t.orderNumber && `· ${t.orderNumber}`} {t.note && `· ${t.note}`}</span>
                <span className="shrink-0 text-muted">{formatDateTime(t.createdAt)} · {t.createdBy}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  )
}

/** Drag-and-drop image manager. images: [{id,url,isCover}] */
export function ImageUploader({ images, onUpload, onDelete, onCover, disabled, max = 8 }) {
  const [drag, setDrag] = useState(false)
  const [progress, setProgress] = useState(null)
  const input = useRef(null)
  const handle = async (files) => {
    const list = [...files].filter((f) => /image\/(jpeg|png|webp)/.test(f.type))
    if (!list.length) return
    setProgress(0)
    try { await onUpload(list, (e) => setProgress(Math.round((e.loaded / (e.total || 1)) * 100))) } finally { setProgress(null) }
  }
  return (
    <div>
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (!disabled) handle(e.dataTransfer.files) }}
        className={cx('flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition',
          drag ? 'border-brand-bright bg-brand-50 shadow-[0_0_0_4px_rgba(23,73,232,0.12)]' : 'border-line bg-mist/50', disabled && 'opacity-50')}>
        <ImagePlus className="mb-2 size-8 text-brand" />
        <p className="text-sm font-medium">Drag images here or <button type="button" disabled={disabled} className="text-brand underline" onClick={() => input.current?.click()}>choose files</button></p>
        <p className="mt-1 text-xs text-muted">JPG, PNG or WebP · up to 5 MB each · max {max} images</p>
        {progress !== null && <div className="mt-3 h-1.5 w-48 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand-bright transition-all" style={{ width: `${progress}%` }} /></div>}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { handle(e.target.files); e.target.value = '' }} />
      </div>
      {images.length > 0 && (
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          <AnimatePresence>
            {images.map((im) => (
              <motion.li key={im.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                className={cx('group relative aspect-[3/4] overflow-hidden rounded-lg ring-2', im.isCover ? 'ring-brand-bright' : 'ring-line')}>
                <img src={im.url} alt="" className="h-full w-full object-cover" />
                {im.isCover && <span className="absolute left-1 top-1 rounded bg-brand-bright px-1.5 py-0.5 text-[10px] font-bold text-white">COVER</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/60 p-1">
                  {!im.isCover && <IconButton label="Set as cover" icon={Star} className="size-8 text-white hover:bg-white/20" onClick={() => onCover(im)} />}
                  <IconButton label="Delete image" icon={Trash2} className="size-8 text-white hover:bg-white/20" onClick={() => onDelete(im)} />
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
