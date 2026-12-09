import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronRight, Loader2, Minus, Plus, Search, ShoppingCart, X } from 'lucide-react'
import { AvailabilityBadge, Badge, Placeholder, Skeleton } from '../ui'
import { StaggerItem } from '../motion'
import { useCart, useToast } from '../../context/AppProviders'
import { productService } from '../../services/shopService'
import { useDebounce } from '../../hooks'
import { cx, formatLKR, storage } from '../../utils'
import { paths } from '../../routes/paths'
import { duration, ease } from '../../utils/motion'
import { useI18n } from '../../i18n'

// ------------------------------------------------------------------ Breadcrumbs
export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 overflow-x-auto">
      <ol className="flex items-center gap-1 whitespace-nowrap text-sm text-muted">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
            {it.to && i < items.length - 1
              ? <Link to={it.to} className="hover:text-brand hover:underline">{it.label}</Link>
              : <span className="font-medium text-body" aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

// ------------------------------------------------------------------ BrowseStepper
const STEPS = ['browse.stepMedium', 'browse.stepGrade', 'browse.stepSubject', 'browse.stepTerm', 'browse.stepMaterials']
export function BrowseStepper({ current, links = [] }) {
  const { t } = useI18n()
  return (
    <div className="mb-6">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted md:hidden">
        {t('browse.stepOf', { n: current + 1, step: t(STEPS[current]) })}
      </p>
      <div className="relative h-1 overflow-hidden rounded-full bg-line md:hidden">
        <motion.div className="h-full bg-brand-bright" initial={{ width: 0 }} animate={{ width: `${((current + 1) / 5) * 100}%` }}
          transition={{ duration: duration.slow, ease: ease.out }} />
      </div>
      <ol className="hidden items-center gap-2 md:flex">
        {STEPS.map((s, i) => {
          const done = i < current
          const active = i === current
          const content = (
            <span className={cx('flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-sm font-medium transition',
              active && 'bg-brand text-white', done && 'bg-brand-50 text-brand hover:bg-brand-100', !done && !active && 'text-muted')}>
              <span className={cx('flex size-6 items-center justify-center rounded-full text-xs font-bold',
                active ? 'bg-white text-brand' : done ? 'bg-brand text-white' : 'bg-line text-muted')}>
                {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
              </span>
              {t(s)}
            </span>
          )
          return (
            <li key={s} className="flex items-center gap-2">
              {i > 0 && <span className={cx('h-px w-6', done || active ? 'bg-brand' : 'bg-line')} />}
              {done && links[i] ? <Link to={links[i]}>{content}</Link> : content}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ------------------------------------------------------------------ SelectionCard
export function SelectionCard({ to, title, subtitle, meta, image, icon, index = 0, disabled }) {
  const inner = (
    <div className={cx('group flex h-full flex-col items-center rounded-xl bg-white p-5 text-center ring-1 ring-line transition duration-150 ease-out',
      disabled ? 'opacity-60' : 'hover:-translate-y-1 hover:shadow-lift hover:ring-2 hover:ring-brand-bright active:scale-[0.98]')}>
      {image ? (
        <img src={image} alt="" className="mb-3 size-16 rounded-lg object-cover" loading="lazy" />
      ) : icon ? (
        <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-brand-50 text-xl font-bold text-brand">{icon}</div>
      ) : null}
      <h3 className="text-base font-semibold leading-snug">{title}</h3>
      {subtitle && <p className="mt-0.5 text-sm text-body">{subtitle}</p>}
      {meta && <p className="mt-2 text-xs font-medium text-muted">{meta}</p>}
    </div>
  )
  return (
    <StaggerItem index={index} className="h-full">
      {disabled ? inner : <Link to={to} className="block h-full rounded-xl">{inner}</Link>}
    </StaggerItem>
  )
}

export function SelectionSkeleton({ count = 6, className }) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
    </div>
  )
}

// ------------------------------------------------------------------ QuantitySelector
export function QuantitySelector({ value, onChange, max = 99, min = 1, disabled, size = 'md' }) {
  const { t } = useI18n()
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const commit = (v) => {
    const n = Math.max(min, Math.min(max, parseInt(v, 10) || min))
    setText(String(n))
    if (n !== value) onChange(n)
  }
  const h = size === 'sm' ? 'h-9' : 'h-11'
  return (
    <div className={cx('inline-flex items-center rounded-lg ring-1 ring-line', h)}>
      <button type="button" aria-label={t('product.decrease')} disabled={disabled || value <= min} onClick={() => commit(value - 1)}
        className="flex h-full w-10 items-center justify-center text-body hover:text-brand disabled:opacity-30"><Minus className="size-4" /></button>
      <div className="relative h-full w-10 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.input key={value} aria-label={t('product.quantity')} inputMode="numeric" disabled={disabled}
            initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: duration.fast }}
            value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, ''))} onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit(e.currentTarget.value)}
            className="tabular absolute inset-0 w-full bg-transparent text-center font-semibold focus:outline-none" />
        </AnimatePresence>
      </div>
      <button type="button" aria-label={t('product.increase')} disabled={disabled || value >= max} onClick={() => commit(value + 1)}
        className="flex h-full w-10 items-center justify-center text-body hover:text-brand disabled:opacity-30"><Plus className="size-4" /></button>
    </div>
  )
}

// ------------------------------------------------------------------ AddToCartButton
export function AddToCartButton({ product, quantity = 1, className, compact = false }) {
  const { add } = useCart()
  const toast = useToast()
  const { t } = useI18n()
  const [state, setState] = useState('idle')
  const out = product.availability === 'OUT_OF_STOCK'
  const click = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (state !== 'idle') return
    setState('loading')
    try {
      await add(product, quantity)
      setState('done')
      setTimeout(() => setState('idle'), 1200)
    } catch (err) {
      setState('idle')
      toast.error(err)
    }
  }
  if (out) {
    return (
      <button disabled className={cx('inline-flex h-10 items-center justify-center rounded-lg bg-gray-100 px-3 text-sm font-semibold text-muted', className)}>
        {compact ? <X className="size-4" aria-label={t('product.outOfStock')} /> : t('product.outOfStock')}
      </button>
    )
  }
  return (
    <button onClick={click} aria-label={t('product.addAria', { name: product.name })}
      className={cx('inline-flex h-10 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition duration-150 active:scale-[0.97]',
        state === 'done' ? 'bg-success text-white' : 'bg-brand text-white hover:bg-brand-bright', className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={state} className="inline-flex items-center gap-2" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }} transition={{ duration: duration.fast }}>
          {state === 'loading' ? <Loader2 className="size-4 animate-spin" />
            : state === 'done' ? <><Check className="size-4" />{!compact && t('product.added')}</>
            : <><ShoppingCart className="size-4" />{!compact && t('product.addToCart')}</>}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}

// ------------------------------------------------------------------ ProductCard
export function ProductCard({ product, index = 0 }) {
  return (
    <StaggerItem index={index} layout className="h-full">
      <div className="group relative flex h-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-line transition duration-200 ease-out hover:-translate-y-1 hover:shadow-lift">
        <Link to={paths.product(product.slug)} className="relative block aspect-[3/4] overflow-hidden bg-mist" tabIndex={-1} aria-hidden>
          {product.coverImageUrl
            ? <img src={product.coverImageUrl} alt="" loading="lazy"
                className="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.04]" />
            : <Placeholder />}
          <Badge className="absolute left-2 top-2 bg-white/95 text-brand shadow-sm">{product.type?.name}</Badge>
        </Link>
        <div className="flex flex-1 flex-col p-3 sm:p-4">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink sm:text-[15px]">
            <Link to={paths.product(product.slug)} className="hover:text-brand">{product.name}</Link>
          </h3>
          {product.author && <p className="mt-0.5 line-clamp-1 text-xs text-muted">{product.author}</p>}
          {product.shortDescription && <p className="mt-1 hidden text-xs text-body sm:line-clamp-2">{product.shortDescription}</p>}
          <div className="mt-auto pt-3">
            <AvailabilityBadge availability={product.availability} quantity={product.stockQuantity} />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="tabular text-base font-bold text-ink">{formatLKR(product.price)}</span>
              <AddToCartButton product={product} compact className="w-10" />
            </div>
          </div>
        </div>
      </div>
    </StaggerItem>
  )
}

export function ProductGrid({ products, loading, count = 8 }) {
  const grid = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4'
  if (loading) {
    return (
      <div className={grid}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl bg-white ring-1 ring-line">
            <Skeleton className="aspect-[3/4] rounded-none" />
            <div className="space-y-2 p-4"><Skeleton className="h-4" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-8" /></div>
          </div>
        ))}
      </div>
    )
  }
  return (
    <motion.div layout className={grid}>
      <AnimatePresence>
        {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </AnimatePresence>
    </motion.div>
  )
}

// ------------------------------------------------------------------ SearchBar with suggestions
export function SearchBar({ className, autoFocus, onDone, dark = false }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [active, setActive] = useState(-1)
  const debounced = useDebounce(q, 250)
  const box = useRef(null)

  useEffect(() => {
    if (debounced.trim().length < 2) { setItems([]); return }
    const ctrl = new AbortController()
    productService.suggest(debounced.trim(), ctrl.signal).then(setItems).catch(() => {})
    return () => ctrl.abort()
  }, [debounced])

  useEffect(() => {
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const go = (to) => { setOpen(false); setQ(''); onDone?.(); navigate(to) }
  const submit = (e) => {
    e.preventDefault()
    if (active >= 0 && items[active]) return go(paths.product(items[active].slug))
    const term = q.trim()
    if (!term) return
    const recent = [term, ...storage.get('anf.recentSearches', []).filter((x) => x !== term)].slice(0, 5)
    storage.set('anf.recentSearches', recent)
    go(paths.search(term))
  }
  const recent = storage.get('anf.recentSearches', [])
  const showRecent = open && q.trim().length < 2 && recent.length > 0

  return (
    <div ref={box} className={cx('relative', className)}>
      <form onSubmit={submit} role="search">
        <Search className={cx('pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2', dark ? 'text-white/60' : 'text-muted')} aria-hidden />
        <input type="search" value={q} autoFocus={autoFocus} placeholder={t('search.placeholder')} aria-label={t('search.label')}
          onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)) }
            if (e.key === 'Escape') setOpen(false)
          }}
          className={cx('h-10 w-full rounded-full pl-9 pr-4 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand-bright',
            dark ? 'bg-white/10 text-white placeholder:text-white/50 focus:bg-white/15' : 'bg-white text-ink ring-1 ring-line')} />
      </form>
      <AnimatePresence>
        {open && (items.length > 0 || showRecent) && (
          <motion.ul initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: duration.fast }}
            className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl bg-white py-1 text-ink shadow-lift ring-1 ring-line" role="listbox">
            {showRecent && <li className="px-4 pb-1 pt-2 text-xs font-semibold uppercase text-muted">{t('search.recent')}</li>}
            {showRecent && recent.map((r) => (
              <li key={r}><button className="w-full px-4 py-2 text-left text-sm hover:bg-mist" onClick={() => go(paths.search(r))}>{r}</button></li>
            ))}
            {items.map((s, i) => (
              <li key={s.slug} role="option" aria-selected={i === active}>
                <button onClick={() => go(paths.product(s.slug))}
                  className={cx('flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-mist', i === active && 'bg-brand-50')}>
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded bg-mist">
                    {s.coverImageUrl ? <img src={s.coverImageUrl} alt="" className="h-full w-full object-cover" /> : <Placeholder className="[&_svg]:size-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-muted">{s.languageName} · {s.gradeName}</p>
                  </div>
                  <span className="tabular text-sm font-semibold">{formatLKR(s.price)}</span>
                </button>
              </li>
            ))}
            {q.trim().length >= 2 && (
              <li className="border-t border-line">
                <button onClick={submit} className="w-full px-4 py-2.5 text-left text-sm font-semibold text-brand hover:bg-mist">
                  {t('search.seeAll', { q: q.trim() })}
                </button>
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
