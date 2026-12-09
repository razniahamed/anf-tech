import { Component, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { BookOpen, Home, Mail, MapPin, Menu, MessageCircle, Phone, Search, ShoppingCart, User, X } from 'lucide-react'
import { Button, Drawer, ErrorState, Logo, Placeholder } from '../components/ui'
import { SearchBar } from '../components/catalog'
import { useAuth, useCart, useSettings } from '../context/AppProviders'
import { paths } from '../routes/paths'
import { cx, formatLKR, formatPhone, telHref } from '../utils'
import StudentEnquiryPopup from '../components/enquiry/StudentEnquiryPopup'
import LanguageSwitcher from '../components/i18n/LanguageSwitcher'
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

function CartBadge({ className }) {
  const { itemCount, bump } = useCart()
  if (!itemCount) return null
  return (
    <motion.span key={bump} initial={{ scale: 1 }} animate={{ scale: [1, 1.25, 1] }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}
      className={cx('absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-brand-bright px-1 text-[11px] font-bold text-white tabular', className)}>
      {itemCount > 99 ? '99+' : itemCount}
    </motion.span>
  )
}

function Header() {
  const { user, isCustomer, isAdmin } = useAuth()
  const { t } = useI18n()
  const [menu, setMenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const [hidden, setHidden] = useState(false)
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setCompact(y > 24)
    setHidden(window.innerWidth < 768 && y > 160 && y > prev + 4)
    if (y < prev - 4) setHidden(false)
  })
  const location = useLocation()
  useEffect(() => { setMenu(false); setSearchOpen(false) }, [location.pathname])

  const accountLink = isCustomer ? paths.account : isAdmin ? paths.admin.dashboard : paths.login()

  return (
    <motion.header animate={{ y: hidden ? '-100%' : 0 }} transition={{ duration: 0.22 }}
      className={cx('sticky top-0 z-40 text-white transition-[background-color,backdrop-filter] duration-200',
        compact ? 'bg-black/90 backdrop-blur-md' : 'bg-black')}>
      <div className={cx('container-page flex items-center gap-4 transition-[height] duration-200 lg:gap-6 xl:gap-10', compact ? 'h-[64px] md:h-[68px] lg:h-[72px]' : 'h-[68px] md:h-[76px] lg:h-[80px]')}>
        <Link to="/" className="shrink-0" aria-label={t('nav.homeAria')}>
          <Logo priority className={cx('transition-[width] duration-200 ease-out',
            compact ? 'w-[84px] md:w-[90px] lg:w-[96px]' : 'w-[88px] md:w-[96px] lg:w-[104px]')} />
        </Link>
        <nav className="hidden shrink-0 items-center gap-1 lg:flex xl:gap-2" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cx('relative whitespace-nowrap px-3 py-2 text-sm font-medium text-white/85 transition hover:text-white', isActive && 'text-white')}>
              {({ isActive }) => (<>
                {t(n.label)}
                {isActive && <motion.span layoutId="nav-ind" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-brand-bright" />}
              </>)}
            </NavLink>
          ))}
        </nav>
        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <SearchBar dark className="w-full max-w-md xl:max-w-xl 2xl:max-w-2xl" />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0 lg:gap-2">
          <button className="flex size-11 items-center justify-center rounded-lg hover:bg-white/10 md:hidden" aria-label={t('nav.search')}
            onClick={() => setSearchOpen((v) => !v)}><Search className="size-5" /></button>
          <LanguageSwitcher />
          <Link to={accountLink} className="hidden h-11 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium hover:bg-white/10 sm:flex">
            <User className="size-5" />{user ? user.fullName.split(' ')[0] : t('nav.login')}
          </Link>
          <button className="flex size-11 items-center justify-center rounded-lg hover:bg-white/10 lg:hidden" aria-label={t('nav.openMenu')}
            onClick={() => setMenu(true)}><Menu className="size-5" /></button>
        </div>
      </div>
      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="container-page pb-3 md:hidden">
            <SearchBar dark autoFocus onDone={() => setSearchOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
      <Drawer open={menu} onClose={() => setMenu(false)} side="right" className="bg-black text-white">
        <div className="flex items-center justify-between p-4">
          <Logo className="w-[96px]" />
          <button onClick={() => setMenu(false)} className="flex size-11 items-center justify-center rounded-lg hover:bg-white/10" aria-label={t('nav.closeMenu')}><X /></button>
        </div>
        <nav className="flex flex-col px-2" aria-label="Mobile">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cx('rounded-lg border-l-4 px-4 py-3 text-base font-medium', isActive ? 'border-brand-bright bg-white/10' : 'border-transparent text-white/85')}>
              {t(n.label)}
            </NavLink>
          ))}
          <NavLink to={accountLink} className="rounded-lg border-l-4 border-transparent px-4 py-3 text-base font-medium text-white/85">
            {user ? t('nav.myAccount') : t('nav.loginSignup')}
          </NavLink>
        </nav>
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
  return (
    <footer className="mt-16 bg-black pb-24 text-white/80 md:pb-0">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo className="w-[150px] lg:w-[170px]" />
          <p className="mt-4 text-sm leading-relaxed">{tx(s['business.tagline'], 'footer.tagline')}</p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white">{t('footer.quickLinks')}</h2>
          <ul className="space-y-2 text-sm">
            {[...NAV, { to: paths.cart, label: 'nav.cart' }, { to: paths.account, label: 'nav.myAccount' }].map((n) => (
              <li key={n.to}><Link to={n.to} className="hover:text-white hover:underline">{t(n.label)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white">{t('footer.contact')}</h2>
          <ul className="space-y-2.5 text-sm">
            {s['contact.phone'] && <li className="flex gap-2"><Phone className="size-4 shrink-0" /><a href={telHref(s['contact.phone'])} className="hover:text-white">{formatPhone(s['contact.phone'])}</a></li>}
            {s['contact.email'] && <li className="flex gap-2"><Mail className="size-4 shrink-0" /><a href={`mailto:${s['contact.email']}`} className="hover:text-white">{s['contact.email']}</a></li>}
            {s['contact.address'] && <li className="flex gap-2"><MapPin className="size-4 shrink-0" /><span>{s['contact.address']}</span></li>}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white">{t('footer.whatsappTitle')}</h2>
          <p className="mb-4 text-sm">{t('footer.whatsappText')}</p>
          {wa && <Button as="a" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" icon={MessageCircle}>{t('footer.chatWithUs')}</Button>}
          {socials.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-3 text-sm">
              {socials.map(([k, label]) => <a key={k} href={s[k]} target="_blank" rel="noopener noreferrer" className="hover:text-brand-bright">{label}</a>)}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-xs text-white/60">© {new Date().getFullYear()} {s['business.name'] || 'ANF TECH'}. {t('footer.rights')}</p>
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
    { to: paths.cart, label: 'nav.cart', icon: ShoppingCart, badge: true },
    { to: isCustomer ? paths.account : paths.login(), label: 'nav.account', icon: User },
  ]
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white md:hidden" aria-label="Bottom">
      <ul className="grid grid-cols-5">
        {items.map(({ to, label, icon: Icon, end, badge }) => (
          <li key={label}>
            <NavLink to={to} end={end}
              className={({ isActive }) => cx('flex h-16 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[11px] font-medium leading-tight', isActive ? 'text-brand' : 'text-muted')}>
              <span className="relative"><Icon className="size-5" />{badge && <CartBadge className="-right-2.5" />}</span>
              <span className="line-clamp-1">{t(label)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function MiniCartDrawer() {
  const { drawer, closeDrawer, itemCount, total } = useCart()
  const navigate = useNavigate()
  const { t } = useI18n()
  const item = drawer.item
  const go = (to) => { closeDrawer(); navigate(to) }
  return (
    <Drawer open={drawer.open} onClose={closeDrawer} title={t('miniCart.title')}>
      {item && (
        <div className="flex gap-4 p-5">
          <div className="h-24 w-18 shrink-0 overflow-hidden rounded-lg bg-mist">
            {item.coverImageUrl ? <img src={item.coverImageUrl} alt="" className="h-full w-full object-cover" /> : <Placeholder />}
          </div>
          <div>
            <p className="font-semibold leading-snug">{item.name}</p>
            <p className="mt-1 text-sm text-muted">{t('miniCart.quantity', { count: item.quantity })}</p>
            <p className="tabular mt-1 font-semibold">{formatLKR(item.lineTotal)}</p>
          </div>
        </div>
      )}
      <div className="border-t border-line p-5">
        <div className="mb-4 flex justify-between text-sm"><span>{t('miniCart.cartItems', { count: itemCount })}</span><span className="tabular font-bold">{formatLKR(total)}</span></div>
        <div className="grid gap-2">
          <Button onClick={() => go(paths.checkout)}>{t('miniCart.checkout')}</Button>
          <Button variant="secondary" onClick={() => go(paths.cart)}>{t('miniCart.viewCart')}</Button>
          <Button variant="ghost" onClick={closeDrawer}>{t('common.continueShopping')}</Button>
        </div>
      </div>
    </Drawer>
  )
}

export default function CustomerLayout() {
  const { pathname } = useLocation()
  const { t } = useI18n()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">{t('nav.skipToContent')}</a>
      <Header />
      <main id="main" className="flex-1">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      <MobileBottomNav />
      <MiniCartDrawer />
      <StudentEnquiryPopup />
    </div>
  )
}
