import { Component, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { ease } from '../utils/motion'
import { ArrowRight, ArrowUpRight, BookOpen, Home, Mail, MapPin, Menu, MessageCircle, Phone, Search, User, X } from 'lucide-react'
import { Button, Drawer, ErrorState, Logo } from '../components/ui'
import { Magnetic, Reveal } from '../components/motion'
import { SearchBar } from '../components/catalog'
import { useAuth, useSettings } from '../context/AppProviders'
import { paths } from '../routes/paths'
import { cx, formatPhone, telHref, whatsappHref } from '../utils'
import StudentEnquiryPopup from '../components/enquiry/StudentEnquiryPopup'
import LanguageSwitcher from '../components/i18n/LanguageSwitcher'
import { ThemeToggle } from '../components/theme'
import { useI18n } from '../i18n'

// labels are translation keys (src/i18n/translations)
const NAV = [
  { to: '/', label: 'nav.home', end: true },
  { to: '/browse', label: 'nav.browseBooks' },
  { to: '/about', label: 'nav.about' },
  { to: '/contact', label: 'nav.contact' },
]

export class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (this.state.error) return <div className="container-page py-16"><ErrorState onRetry={() => window.location.reload()} /></div>
    return this.props.children
  }
}

/** Slim contact strip above the header (tablet/desktop): phone, email, WhatsApp from Admin → Settings. */
function ContactStrip() {
  const s = useSettings()
  const { t } = useI18n()
  const wa = s['contact.whatsapp_number']
  const link = 'flex items-center gap-1.5 text-white/70 transition hover:text-white'
  return (
    <div className="hidden bg-navy text-[12.5px] md:block">
      <div className="container-page flex h-9 items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-5">
          {s['contact.phone'] && <a href={telHref(s['contact.phone'])} className={link}><Phone className="size-3.5" aria-hidden />{formatPhone(s['contact.phone'])}</a>}
          {s['contact.email'] && <a href={`mailto:${s['contact.email']}`} className={link}><Mail className="size-3.5" aria-hidden />{s['contact.email']}</a>}
          {s['contact.address'] && <span className="hidden min-w-0 items-center gap-1.5 truncate text-white/50 xl:flex"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{s['contact.address']}</span></span>}
        </div>
        {wa && (
          <a href={whatsappHref(wa)} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1.5 font-semibold text-white transition hover:text-[#5ee08f]">
            <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-[#25d366] opacity-60" /><span className="relative size-2 rounded-full bg-[#25d366]" /></span>
            {t('footer.chatWithUs')} · WhatsApp
          </a>
        )}
      </div>
    </div>
  )
}

/** Thin progress line that sweeps across the top on every route change. */
function RouteProgress() {
  const { pathname } = useLocation()
  return (
    <motion.span key={pathname} className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-brand-bright"
      initial={{ scaleX: 0, opacity: 1 }} animate={{ scaleX: 1, opacity: 0 }}
      transition={{ scaleX: { duration: 0.6, ease: ease.out }, opacity: { duration: 0.3, delay: 0.5 } }} aria-hidden />
  )
}

function Header() {
  const { user, isCustomer, isAdmin } = useAuth()
  const { t } = useI18n()
  const s = useSettings()
  const [menu, setMenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 8)
    setHidden(window.innerWidth < 768 && y > 160 && y > prev + 4)
    if (y < prev - 4) setHidden(false)
  })
  const location = useLocation()
  useEffect(() => { setMenu(false); setSearchOpen(false) }, [location.pathname])

  const accountLink = isCustomer ? paths.account : isAdmin ? paths.admin.dashboard : paths.login()
  const wa = s['contact.whatsapp_number']

  return (
    <motion.header animate={{ y: hidden ? '-100%' : 0 }} transition={{ duration: 0.25, ease: ease.out }}
      className={cx('site-header sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300',
        scrolled ? 'border-white/10 bg-navy/90 shadow-[0_10px_30px_-12px_rgba(7,11,26,0.55)] backdrop-blur-xl backdrop-saturate-150' : 'border-white/[0.06] bg-navy')}>
      <div className="container-page flex h-16 items-center gap-3 lg:h-[72px] lg:gap-6">
        <Link to="/" className="shrink-0 rounded-lg" aria-label={t('nav.homeAria')}>
          <Logo priority className="w-[74px] lg:w-[84px]" />
        </Link>
        <nav className="hidden shrink-0 items-center gap-0.5 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cx('relative whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-200', isActive ? 'text-ink' : 'text-muted hover:text-ink')}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-mist ring-1 ring-line/70" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                <span className="relative">{t(n.label)}</span>
              </>)}
            </NavLink>
          ))}
        </nav>
        {/* inline search where it fits; on phones and on 1024–1279px (full menu shown) it opens below the header */}
        <div className="hidden min-w-0 flex-1 justify-center md:flex lg:hidden xl:flex">
          <SearchBar tone="header" shortcut className="w-full max-w-md xl:max-w-lg" />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0 lg:ml-auto lg:gap-2 xl:ml-0">
          <button className="flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-mist md:hidden lg:flex xl:hidden" aria-label={t('nav.search')}
            aria-expanded={searchOpen} onClick={() => setSearchOpen((v) => !v)}>{searchOpen ? <X className="size-5" /> : <Search className="size-5" />}</button>
          <ThemeToggle />
          <LanguageSwitcher />
          <Link to={accountLink} className="hidden h-10 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-mist sm:flex">
            <User className="size-4" />{user ? user.fullName.split(' ')[0] : t('nav.login')}
          </Link>
          <button className="flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-mist lg:hidden" aria-label={t('nav.openMenu')}
            onClick={() => setMenu(true)}><Menu className="size-5" /></button>
        </div>
      </div>
      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: ease.out }} className="container-page md:hidden lg:block xl:hidden">
            <div className="pb-3"><SearchBar tone="header" autoFocus onDone={() => setSearchOpen(false)} /></div>
          </motion.div>
        )}
      </AnimatePresence>
      <Drawer open={menu} onClose={() => setMenu(false)} side="right" className="bg-surface">
        <div className="flex items-center justify-between px-5 py-4">
          <Logo className="w-[80px]" />
          <button onClick={() => setMenu(false)} className="flex size-10 items-center justify-center rounded-full ring-1 ring-line transition hover:bg-mist" aria-label={t('nav.closeMenu')}><X className="size-5" /></button>
        </div>
        <motion.nav className="flex flex-col px-3 pt-2" aria-label="Mobile" initial="hidden" animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}>
          {[...NAV, { to: accountLink, label: user ? 'nav.myAccount' : 'nav.loginSignup' }].map((n) => (
            <motion.div key={n.label} variants={{ hidden: { opacity: 0, x: 24 }, show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: ease.out } } }}>
              <NavLink to={n.to} end={n.end}
                className={({ isActive }) => cx('flex items-center justify-between rounded-2xl px-4 py-3.5 font-display text-[19px] font-semibold transition', isActive ? 'bg-brand-50 text-brand' : 'text-ink hover:bg-mist')}>
                {t(n.label)}<ArrowRight className="size-4 opacity-40" />
              </NavLink>
            </motion.div>
          ))}
        </motion.nav>
        <div className="mx-5 mt-6 border-t border-line pt-5">
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{t('language.label')}</p>
          <LanguageSwitcher full id="drawer-lang" />
          <p className="mb-2.5 mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{t('theme.label')}</p>
          <ThemeToggle full />
        </div>
        {wa && (
          <div className="mx-5 mt-6">
            <Button as="a" href={whatsappHref(wa)} target="_blank" rel="noopener noreferrer" variant="whatsapp" icon={MessageCircle} className="w-full">{t('footer.chatWithUs')}</Button>
            {s['contact.phone'] && <a href={telHref(s['contact.phone'])} className="mt-3 flex items-center justify-center gap-2 text-sm font-medium text-muted"><Phone className="size-4" />{formatPhone(s['contact.phone'])}</a>}
          </div>
        )}
      </Drawer>
    </motion.header>
  )
}

function Footer() {
  const s = useSettings()
  const { t, tx } = useI18n()
  const wa = s['contact.whatsapp_number']
  const socials = [['social.facebook', 'Facebook'], ['social.instagram', 'Instagram'], ['social.youtube', 'YouTube'], ['social.tiktok', 'TikTok']]
    .filter(([k]) => s[k])
  const heading = 'mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45'
  const link = 'text-[15px] text-white/75 transition hover:text-white'
  return (
    <footer className="relative mt-24 overflow-hidden bg-navy pb-24 text-white md:pb-0">
      <div className="bg-grid-dark mask-radial pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-brand/30 blur-[120px]" aria-hidden />
      {/* call to action */}
      {wa && (
        <Reveal className="container-page relative pt-16 sm:pt-20">
          <div className="flex flex-col items-center justify-between gap-8 rounded-3xl bg-white/[0.04] px-6 py-10 text-center ring-1 ring-white/10 sm:px-10 lg:flex-row lg:text-left">
            <div className="max-w-xl">
              <h2 className="font-display text-[26px] font-bold leading-tight text-white sm:text-[32px]">{t('footer.ctaTitle')}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-white/65">{t('footer.ctaText')}</p>
            </div>
            <Magnetic>
              <Button as="a" href={whatsappHref(wa)} target="_blank" rel="noopener noreferrer" size="xl" variant="whatsapp" icon={MessageCircle} className="rounded-full">
                {t('footer.chatWithUs')}
              </Button>
            </Magnetic>
          </div>
        </Reveal>
      )}
      <div className="container-page relative grid gap-12 py-16 text-center sm:grid-cols-2 sm:text-left lg:grid-cols-[1.4fr_1fr_1.3fr_1fr]">
        <div className="flex flex-col items-center sm:items-start">
          <Logo className="w-[120px]" />
          <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-white/65">{tx(s['business.tagline'], 'footer.tagline')}</p>
          {socials.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
              {socials.map(([k, label]) => (
                <a key={k} href={s[k]} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-white/75 ring-1 ring-white/15 transition hover:bg-white hover:text-navy">
                  {label}<ArrowUpRight className="size-3" />
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h2 className={heading}>{t('footer.quickLinks')}</h2>
          <ul className="space-y-3">
            {[...NAV, { to: '/search', label: 'nav.search' }, { to: paths.account, label: 'nav.myAccount' }].map((n) => (
              <li key={n.to}><Link to={n.to} className={link}>{t(n.label)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className={heading}>{t('footer.contact')}</h2>
          <ul className="flex flex-col items-center space-y-3.5 sm:items-start">
            {s['contact.phone'] && <li><a href={telHref(s['contact.phone'])} className={cx(link, 'flex items-center gap-3')}><Phone className="size-4 shrink-0 text-brand-bright" />{formatPhone(s['contact.phone'])}</a></li>}
            {s['contact.email'] && <li><a href={`mailto:${s['contact.email']}`} className={cx(link, 'flex items-center gap-3 break-all')}><Mail className="size-4 shrink-0 text-brand-bright" />{s['contact.email']}</a></li>}
            {s['contact.address'] && (
              <li className="flex max-w-xs flex-col items-center gap-2 text-[15px] text-white/75 sm:flex-row sm:items-start sm:gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand-bright" />
                <span className="text-balance whitespace-pre-line">{s['contact.address']}</span>
              </li>
            )}
          </ul>
        </div>
        <div className="flex flex-col items-center sm:items-start">
          <h2 className={heading}>{t('footer.whatsappTitle')}</h2>
          <p className="max-w-xs text-[15px] leading-relaxed text-white/65">{t('footer.whatsappText')}</p>
          {wa && (
            <a href={whatsappHref(wa)} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center gap-2 text-[15px] font-semibold text-white transition hover:text-[#5ee08f]">
              <MessageCircle className="size-4" />{formatPhone(wa)}
            </a>
          )}
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <p className="container-page py-6 text-center text-xs text-white/45 sm:text-left">© {new Date().getFullYear()} {s['business.name'] || 'ANF TECH'}. {t('footer.rights')}</p>
      </div>
    </footer>
  )
}

function MobileBottomNav() {
  const { isCustomer } = useAuth()
  const { t } = useI18n()
  const items = [
    { to: '/', label: 'nav.home', icon: Home, end: true },
    { to: '/browse', label: 'common.browse', icon: BookOpen },
    { to: '/search', label: 'nav.search', icon: Search },
    { to: isCustomer ? paths.account : paths.login(), label: 'nav.account', icon: User },
  ]
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-surface/90 backdrop-blur-xl md:hidden" aria-label="Bottom">
      <ul className="grid grid-cols-4">
        {items.map(({ to, label, icon: Icon, end }) => (
          <li key={label}>
            <NavLink to={to} end={end}
              className={({ isActive }) => cx('relative flex h-16 flex-col items-center justify-center gap-1 px-0.5 text-center text-[11px] font-semibold leading-tight transition-colors', isActive ? 'text-brand' : 'text-muted')}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="bottom-ind" className="absolute top-0 h-0.5 w-8 rounded-full bg-brand" />}
                <Icon className="size-5" strokeWidth={isActive ? 2.4 : 2} aria-hidden />
                <span className="line-clamp-1">{t(label)}</span>
              </>)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function CustomerLayout() {
  const { pathname } = useLocation()
  const { t } = useI18n()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-2">{t('nav.skipToContent')}</a>
      <RouteProgress />
      <ContactStrip />
      <Header />
      <main id="main" className="flex-1">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      <MobileBottomNav />
      <StudentEnquiryPopup />
    </div>
  )
}
