import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, ChevronRight, Home, MessageCircle, Search } from 'lucide-react'
import { AvailabilityBadge, Badge, Button, Skeleton } from '../ui'
import { StaggerItem } from '../motion'
import { useSettings } from '../../context/AppProviders'
import { productService } from '../../services/shopService'
import { useDebounce } from '../../hooks'
import { bookEnquiryMessage, cx, formatLKR, storage, whatsappHref } from '../../utils'
import { paths } from '../../routes/paths'
import { duration, ease } from '../../utils/motion'
import { useI18n } from '../../i18n'

// ------------------------------------------------------------------ colour tones
// Rich, muted tones for generated covers and subject tiles. The same subject always gets the same tone.
const TONES = [
  { from: '#0a2287', to: '#2b5cff', soft: '#eef3ff', text: '#1238c4' }, // logo blue
  { from: '#0b3b3a', to: '#169084', soft: '#e8f6f4', text: '#0f766e' }, // teal
  { from: '#311a5c', to: '#7650c8', soft: '#f2edfb', text: '#6d3fc0' }, // violet
  { from: '#561523', to: '#c0414f', soft: '#fcedef', text: '#b3263a' }, // garnet
  { from: '#13351f', to: '#2f8a52', soft: '#eaf6ee', text: '#1f7a43' }, // forest
  { from: '#3d1450', to: '#b23a8a', soft: '#fbeef6', text: '#9b2c78' }, // plum
]
export const toneFor = (key = '') => {
  let h = 2166136261 // FNV-1a: spreads similar names across tones
  for (const ch of String(key)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return TONES[h % TONES.length]
}
// Soft accent palette (same family as the contact cards). Used for tints and small accents only.
export const ACCENTS = [
  { c: '#2b5cff', soft: '#eef3ff', text: '#1238c4' }, // blue
  { c: '#7c4dff', soft: '#f3efff', text: '#5b34d6' }, // violet
  { c: '#0ea5a4', soft: '#e6f7f6', text: '#0f766e' }, // teal
  { c: '#f59e0b', soft: '#fff6e5', text: '#b45309' }, // amber
  { c: '#e8416f', soft: '#fdeef2', text: '#be1e4d' }, // rose
  { c: '#1fa855', soft: '#e9f8ef', text: '#178f47' }, // green
]
export const accentAt = (i = 0) => ACCENTS[((i % ACCENTS.length) + ACCENTS.length) % ACCENTS.length]
/** Each medium keeps its own colour everywhere: Tamil amber, Sinhala rose, English blue. */
export const mediumAccent = (slug = '') =>
  ({ tamil: ACCENTS[3], sinhala: ACCENTS[4], english: ACCENTS[0] })[String(slug).toLowerCase().split(/[-\s]/)[0]] || ACCENTS[1]

const gradeNumber = (g = '') => (String(g).match(/\d+/) || [''])[0]

// ------------------------------------------------------------------ BookCover
/**
 * Book cover. Uses the uploaded cover image when there is one; otherwise draws a typographic
 * cover from the book's real catalogue data (subject, grade, medium, type) so every book has a
 * distinct, consistent thumbnail. Sizes itself with container-query units, so it works from a
 * 36px search suggestion up to the large product preview.
 */
export function BookCover({ imageUrl, title, subject, grade, medium, type, detail, className, imgClassName, alt = '' }) {
  if (imageUrl) {
    return <img src={imageUrl} alt={alt} loading="lazy" decoding="async" className={cx('h-full w-full object-cover', imgClassName, className)} />
  }
  const tone = toneFor(subject || title)
  const num = gradeNumber(grade)
  return (
    <div className={cx('@container relative h-full w-full overflow-hidden text-white select-none', className)}
      style={{ background: `linear-gradient(155deg, ${tone.to} 0%, ${tone.from} 72%)` }} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      {/* swoosh echoing the ANF badge */}
      <svg viewBox="0 0 100 133" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-[0.16]" aria-hidden>
        <path d="M-10 70 C 25 40, 70 35, 115 50" stroke="#fff" strokeWidth="1.2" fill="none" />
        <path d="M-10 78 C 30 50, 72 46, 115 60" stroke="#fff" strokeWidth="0.6" fill="none" />
      </svg>
      {num && <span className="absolute -bottom-[6cqw] -right-[4cqw] font-display text-[62cqw] font-extrabold leading-none text-white/[0.09]" aria-hidden>{num}</span>}
      {/* spine */}
      <span className="absolute inset-y-0 left-0 w-[5cqw] bg-black/20" aria-hidden />
      <span className="absolute inset-y-0 left-[5cqw] w-px bg-white/25" aria-hidden />
      <div className="relative flex h-full flex-col pb-[8cqw] pl-[13cqw] pr-[8cqw] pt-[9cqw]">
        <div className="flex items-start justify-between gap-[3cqw]">
          {type && <span className="rounded-[1.5cqw] bg-white/15 px-[3cqw] py-[1cqw] text-[5.5cqw] font-semibold uppercase leading-tight tracking-[0.08em]">{type}</span>}
          <span className="ml-auto font-display text-[5cqw] font-extrabold tracking-[0.18em] text-white/70">ANF</span>
        </div>
        <div className="mt-auto">
          {grade && <p className="text-[6.5cqw] font-semibold text-white/75">{grade}</p>}
          <p className="mt-[1cqw] line-clamp-3 font-display text-[11.5cqw] font-bold leading-[1.08]">{subject || title}</p>
          {detail && <p className="mt-[2cqw] line-clamp-1 text-[5.5cqw] font-medium text-white/75">{detail}</p>}
          {medium && <p className="mt-[5cqw] border-t border-white/20 pt-[3cqw] text-[5cqw] font-semibold uppercase tracking-[0.1em] text-white/70">{medium}</p>}
        </div>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Breadcrumbs
export function Breadcrumbs({ items, className }) {
  return (
    <nav aria-label="Breadcrumb" className={cx('no-scrollbar mb-5 overflow-x-auto', className)}>
      <ol className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-muted">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-3.5 text-line" strokeWidth={2.5} aria-hidden />}
            {it.to && i < items.length - 1
              ? <Link to={it.to} className="flex items-center gap-1 rounded-md transition hover:text-brand">
                  {i === 0 && <Home className="size-3.5" aria-hidden />}{it.label}
                </Link>
              : <span className="max-w-[60vw] truncate font-semibold text-ink sm:max-w-none" aria-current="page">{it.label}</span>}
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
  const pct = (current / (STEPS.length - 1)) * 100
  return (
    <div className="mb-8">
      {/* mobile: label + progress */}
      <div className="md:hidden">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-brand">
          {t('browse.stepOf', { n: current + 1, step: t(STEPS[current]) })}
        </p>
        <div className="relative h-1 overflow-hidden rounded-full bg-line">
          <motion.div className="h-full rounded-full bg-brand-bright" initial={{ width: 0 }} animate={{ width: `${((current + 1) / STEPS.length) * 100}%` }}
            transition={{ duration: 0.6, ease: ease.out }} />
        </div>
      </div>
      {/* desktop: connected steps */}
      <ol className="relative hidden grid-cols-5 md:grid">
        <span className="absolute left-[10%] right-[10%] top-4 h-px bg-line" aria-hidden />
        <motion.span className="absolute left-[10%] top-4 h-px origin-left bg-brand" aria-hidden
          initial={{ width: 0 }} animate={{ width: `${pct * 0.8}%` }} transition={{ duration: 0.7, ease: ease.out }} />
        {STEPS.map((s, i) => {
          const done = i < current
          const active = i === current
          const dot = (
            <span className={cx('relative z-10 flex size-8 items-center justify-center rounded-full text-xs font-bold ring-4 ring-mist transition',
              active ? 'bg-brand text-white shadow-lift' : done ? 'bg-brand-50 text-brand group-hover:bg-brand-100' : 'bg-surface text-muted ring-offset-0 outline outline-1 outline-line')}>
              {done ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              {active && <motion.span layoutId="step-ring" className="absolute -inset-1 rounded-full ring-2 ring-brand-bright/30" />}
            </span>
          )
          const label = <span className={cx('mt-2 text-xs font-semibold', active ? 'text-ink' : done ? 'text-brand' : 'text-muted')}>{t(s)}</span>
          return (
            <li key={s} className="flex flex-col items-center text-center">
              {done && links[i]
                ? <Link to={links[i]} className="group flex flex-col items-center">{dot}{label}</Link>
                : <span className="flex flex-col items-center" aria-current={active ? 'step' : undefined}>{dot}{label}</span>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ------------------------------------------------------------------ Selection cards
const cardBase = 'group relative flex h-full overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition duration-300 ease-out'
const cardHover = 'hover:-translate-y-1 hover:shadow-lift hover:ring-brand-200 active:translate-y-0'

function CardArrow({ className }) {
  return (
    <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-full bg-mist text-ink transition duration-300 group-hover:bg-brand group-hover:text-white', className)} aria-hidden>
      <ArrowRight className="size-4 transition duration-300 group-hover:translate-x-0.5" />
    </span>
  )
}

/**
 * Card for each browse step. `variant`:
 *  - medium:  large card with the medium's own script as the visual
 *  - grade:   numeral tile
 *  - subject: tone-coloured monogram + item count
 *  - term:    term number + item count
 */
export function SelectionCard({ to, title, subtitle, meta, image, icon, index = 0, disabled, variant = 'default', toneKey, watermark, accent }) {
  const acc = accent || accentAt(index)
  const accStyle = { '--acc': acc.c, '--acc-soft': acc.soft, '--acc-text': acc.text }
  let inner
  if (variant === 'medium') {
    inner = (
      <div style={accStyle} className={cx(cardBase, 'min-h-52 flex-col p-6 sm:p-7 lg:min-h-64 lg:p-8', !disabled && 'hover:-translate-y-1 hover:shadow-lift hover:ring-[var(--acc)]/40')}>
        <span className="absolute inset-x-0 top-0 z-10 h-1 bg-[var(--acc)] opacity-80" aria-hidden />
        <span className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-[var(--acc)]/10 dark:bg-[var(--acc)]/15 transition duration-500 group-hover:scale-110" aria-hidden />
        <span className="pointer-events-none absolute -right-3 top-3 whitespace-nowrap font-display text-[72px] font-extrabold leading-none text-[var(--acc)] opacity-[0.12] transition duration-500 group-hover:-translate-x-2 group-hover:opacity-20 sm:text-[80px]" aria-hidden>
          {watermark || icon}
        </span>
        {image
          ? <img src={image} alt="" className="relative size-14 rounded-xl object-cover" loading="lazy" />
          : <span className="relative flex size-12 items-center justify-center rounded-xl bg-[var(--acc)] font-display text-lg font-bold text-white shadow-[0_10px_20px_-8px_var(--acc)]">{icon}</span>}
        <div className="relative mt-auto flex items-end justify-between gap-4 pt-10">
          <div>
            <h3 className="text-xl font-bold leading-snug lg:text-2xl">{title}</h3>
            {subtitle && subtitle !== title && <p className="mt-1 text-[15px] text-body lg:text-base">{subtitle}</p>}
            {meta && <p className="mt-1 text-sm text-muted">{meta}</p>}
          </div>
          <CardArrow />
        </div>
      </div>
    )
  } else if (variant === 'grade') {
    const n = gradeNumber(title)
    inner = (
      <div style={accStyle} className={cx(cardBase, 'aspect-square flex-col items-center justify-center p-3 text-center', !disabled && cardHover, !disabled && 'hover:bg-[var(--acc)] hover:ring-[var(--acc)]')}>
        <span className="absolute inset-x-6 bottom-0 h-1 rounded-t-full bg-[var(--acc)] transition duration-300 group-hover:opacity-0" aria-hidden />
        <span className="font-display text-[40px] font-extrabold leading-none tracking-tight text-[var(--acc-text)] dark:text-[var(--acc)] transition duration-300 group-hover:text-white sm:text-5xl">{n || icon}</span>
        <span className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted transition duration-300 group-hover:text-white/80">{n ? title.replace(n, '').trim() || title : title}</span>
      </div>
    )
  } else if (variant === 'subject') {
    const tone = toneFor(toneKey || title)
    inner = (
      <div className={cx(cardBase, 'flex-col p-5', !disabled && cardHover)}>
        {image
          ? <img src={image} alt="" className="size-12 rounded-xl object-cover" loading="lazy" />
          : <span className="flex size-12 items-center justify-center rounded-xl bg-[var(--ts)] font-display text-lg font-bold text-[var(--tt)] dark:bg-[var(--tc)]/25 dark:text-white" style={{ '--ts': tone.soft, '--tt': tone.text, '--tc': tone.to }}>{icon}</span>}
        <h3 className="mt-4 text-base font-bold leading-snug sm:text-[17px]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-body">{subtitle}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          {meta && <span className="text-xs font-semibold text-muted">{meta}</span>}
          <CardArrow className="ml-auto size-8" />
        </div>
      </div>
    )
  } else if (variant === 'term') {
    inner = (
      <div style={accStyle} className={cx(cardBase, 'flex-col p-5 sm:p-6', !disabled && cardHover)}>
        <span className="pointer-events-none absolute -bottom-12 -left-12 size-36 rounded-full bg-[var(--acc)]/10 dark:bg-[var(--acc)]/15 transition duration-500 group-hover:scale-125" aria-hidden />
        <div className="relative flex items-start justify-between">
          <span className="font-display text-5xl font-extrabold leading-none tracking-tight text-[var(--acc-text)] dark:text-[var(--acc)]">{icon}</span>
          <CardArrow />
        </div>
        <h3 className="relative mt-6 text-base font-bold sm:text-lg">{title}</h3>
        {meta && <p className="relative mt-0.5 text-sm text-muted">{meta}</p>}
      </div>
    )
  } else {
    inner = (
      <div className={cx(cardBase, 'flex-col items-center p-5 text-center', !disabled && cardHover)}>
        {image ? <img src={image} alt="" className="mb-3 size-16 rounded-lg object-cover" loading="lazy" />
          : icon ? <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-brand-50 text-xl font-bold text-brand">{icon}</div> : null}
        <h3 className="text-base font-semibold leading-snug">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-body">{subtitle}</p>}
        {meta && <p className="mt-2 text-xs font-medium text-muted">{meta}</p>}
      </div>
    )
  }
  return (
    <StaggerItem index={index} className="h-full">
      {disabled ? <div className="h-full opacity-60">{inner}</div> : <Link to={to} className="block h-full rounded-2xl">{inner}</Link>}
    </StaggerItem>
  )
}

export function SelectionSkeleton({ count = 6, className, itemClassName = 'h-40' }) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} className={cx('rounded-2xl', itemClassName)} />)}
    </div>
  )
}

// ------------------------------------------------------------------ WhatsAppEnquiryButton
/** Opens WhatsApp with a ready-made enquiry for this book (name + price), sent to the shop's configured number. */
export function WhatsAppEnquiryButton({ product, className, size = 'lg' }) {
  const { t } = useI18n()
  const settings = useSettings()
  const number = settings['contact.whatsapp_number']
  if (!number) return null
  return (
    <Button as="a" href={whatsappHref(number, bookEnquiryMessage(product))} target="_blank" rel="noopener noreferrer"
      size={size} variant="whatsapp" icon={MessageCircle} className={className}>
      {t('product.whatsapp')}
    </Button>
  )
}

// ------------------------------------------------------------------ ProductCard
export function ProductCard({ product, index = 0 }) {
  const href = paths.product(product.slug)
  const tone = toneFor(product.subjectName || product.name)
  return (
    <StaggerItem index={index} layout className="h-full">
      <article className="group relative flex h-full flex-col">
        {/* book on a soft "shelf" */}
        <Link to={href} tabIndex={-1} aria-hidden style={{ '--ts': tone.soft, '--tc': tone.to }}
          className="relative block overflow-hidden rounded-2xl bg-[linear-gradient(180deg,var(--ts)_0%,var(--color-surface)_140%)] px-[14%] pb-[10%] pt-[12%] ring-1 ring-black/[0.03] transition duration-300 group-hover:ring-black/[0.06] dark:bg-[linear-gradient(180deg,color-mix(in_oklab,var(--tc)_22%,transparent)_0%,transparent_140%)] dark:ring-white/[0.06]">
          <div className="relative aspect-[3/4] overflow-hidden rounded-[6px] shadow-[0_18px_30px_-14px_rgba(7,11,26,0.45),0_4px_8px_-4px_rgba(7,11,26,0.2)] transition duration-500 ease-out group-hover:-translate-y-1.5 group-hover:shadow-[0_28px_40px_-16px_rgba(7,11,26,0.5)]">
            <BookCover imageUrl={product.coverImageUrl} title={product.name} subject={product.subjectName} grade={product.gradeName}
              medium={product.languageName} type={product.type?.name} imgClassName="transition duration-500 group-hover:scale-[1.03]" />
          </div>
          {product.coverImageUrl && product.type?.name && <Badge className="absolute left-3 top-3 bg-surface/95 text-brand shadow-sm">{product.type.name}</Badge>}
        </Link>
        <div className="flex flex-1 flex-col px-1 pt-3.5">
          {(product.subjectName || product.gradeName) && (
            <p className="line-clamp-1 text-xs font-medium text-muted">{[product.subjectName, product.gradeName].filter(Boolean).join(' · ')}</p>
          )}
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-ink sm:text-[15px]">
            <Link to={href} className="transition hover:text-brand">
              <span className="absolute inset-0 z-10 rounded-2xl" aria-hidden />
              {product.name}
            </Link>
          </h3>
          <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-1 pt-3">
            <p className="tabular font-display text-base font-bold text-ink sm:text-[17px]">{formatLKR(product.price)}</p>
            <AvailabilityBadge availability={product.availability} quantity={product.stockQuantity} />
          </div>
        </div>
      </article>
    </StaggerItem>
  )
}

const GRID = 'grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5'
export function ProductGrid({ products, loading, count = 8, className }) {
  if (loading) {
    return (
      <div className={cx(GRID, className)}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[4/5] rounded-2xl" />
            <div className="space-y-2 px-1 pt-3.5"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-4" /><Skeleton className="h-5 w-1/3" /></div>
          </div>
        ))}
      </div>
    )
  }
  return (
    <motion.div layout className={cx(GRID, className)}>
      <AnimatePresence>
        {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </AnimatePresence>
    </motion.div>
  )
}

// ------------------------------------------------------------------ SearchBar with suggestions
/** `tone`: 'light' (default, on white), 'dark' (on navy), 'header' (soft grey field in the header). */
export function SearchBar({ className, autoFocus, onDone, dark = false, tone, size = 'md', shortcut = false }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [active, setActive] = useState(-1)
  const debounced = useDebounce(q, 250)
  const box = useRef(null)
  const input = useRef(null)
  const look = tone || (dark ? 'dark' : 'light')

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

  // "/" focuses the search field (desktop)
  useEffect(() => {
    if (!shortcut) return
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return
      if (!input.current?.offsetParent) return
      e.preventDefault(); input.current.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [shortcut])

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

  const field = {
    light: 'bg-surface text-ink ring-1 ring-line shadow-card placeholder:text-muted focus:ring-2 focus:ring-brand-bright',
    header: 'bg-mist text-ink ring-1 ring-transparent placeholder:text-muted hover:ring-line focus:bg-surface focus:ring-2 focus:ring-brand-bright',
    dark: 'bg-white/10 text-white placeholder:text-white/50 focus:bg-white/15 focus:ring-2 focus:ring-brand-bright',
  }[look]
  const h = size === 'lg' ? 'h-14 pl-12 text-base' : 'h-11 pl-10 text-sm'

  return (
    <div ref={box} className={cx('relative', className)}>
      <form onSubmit={submit} role="search">
        <Search className={cx('pointer-events-none absolute top-1/2 -translate-y-1/2', size === 'lg' ? 'left-4 size-5' : 'left-3.5 size-4', look === 'dark' ? 'text-white/60' : 'text-muted')} aria-hidden />
        <input ref={input} type="search" value={q} autoFocus={autoFocus} placeholder={t('search.placeholder')} aria-label={t('search.label')}
          onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)) }
            if (e.key === 'Escape') { setOpen(false); e.currentTarget.blur() }
          }}
          className={cx('w-full rounded-full pr-12 transition duration-200 focus:outline-none', h, field)} />
        {shortcut && !q && (
          <kbd className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-surface px-1.5 text-[11px] font-semibold text-muted lg:block" aria-hidden>/</kbd>
        )}
      </form>
      <AnimatePresence>
        {open && (items.length > 0 || showRecent) && (
          <motion.ul initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: duration.base, ease: ease.out }}
            className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 origin-top overflow-hidden rounded-2xl bg-surface p-1.5 text-ink shadow-float ring-1 ring-line" role="listbox">
            {showRecent && <li className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{t('search.recent')}</li>}
            {showRecent && recent.map((r) => (
              <li key={r}><button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-mist" onClick={() => go(paths.search(r))}>{r}</button></li>
            ))}
            {items.map((s, i) => (
              <li key={s.slug} role="option" aria-selected={i === active}>
                <button onClick={() => go(paths.product(s.slug))}
                  className={cx('flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-mist', i === active && 'bg-brand-50')}>
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded-[4px] shadow-sm">
                    <BookCover imageUrl={s.coverImageUrl} title={s.name} grade={s.gradeName} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-semibold">{s.name}</p>
                    <p className="text-xs text-muted">{s.languageName} · {s.gradeName}</p>
                  </div>
                  <span className="tabular text-sm font-bold">{formatLKR(s.price)}</span>
                </button>
              </li>
            ))}
            {q.trim().length >= 2 && (
              <li className="mt-1 border-t border-line pt-1">
                <button onClick={submit} className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-brand hover:bg-brand-50">
                  {t('search.seeAll', { q: q.trim() })}<ArrowRight className="size-4" />
                </button>
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
