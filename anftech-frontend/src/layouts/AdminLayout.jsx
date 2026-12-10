import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import {
  BarChart3, Boxes, ExternalLink, FolderTree, GraduationCap, LogOut, Menu, Package, Settings, ShieldCheck, ShoppingBag, UserCircle, Users,
} from 'lucide-react'
import { Drawer, Logo, Spinner } from '../components/ui'
import { useAuth } from '../context/AppProviders'
import { paths } from '../routes/paths'
import { cx } from '../utils'
import { ErrorBoundary } from './CustomerLayout'
import { ThemeToggle } from '../components/theme'
import { ForceLanguage } from '../i18n'

const NAV = [
  { to: paths.admin.dashboard, label: 'Dashboard', icon: BarChart3, end: true },
  { to: paths.admin.orders, label: 'Orders', icon: ShoppingBag },
  { to: paths.admin.products, label: 'Products', icon: Package },
  { to: paths.admin.inventory, label: 'Inventory', icon: Boxes },
  { to: '/admin/catalog', label: 'Catalogue', icon: FolderTree },
  { to: paths.admin.customers, label: 'Customers', icon: Users },
  { to: paths.admin.studentEnquiries, label: 'Student Enquiries', icon: GraduationCap },
  { to: paths.admin.users, label: 'Admin users', icon: ShieldCheck, sa: true },
  { to: paths.admin.settings, label: 'Settings', icon: Settings, sa: true },
]

function SideNav({ onNavigate }) {
  const { isSuperAdmin } = useAuth()
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Admin">
      {NAV.filter((n) => !n.sa || isSuperAdmin).map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate}
          className={({ isActive }) => cx('flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition',
            isActive ? 'bg-brand text-white' : 'text-white/75 hover:bg-white/10 hover:text-white')}>
          <Icon className="size-5" aria-hidden />{label}
        </NavLink>
      ))}
    </nav>
  )
}

/** The admin panel is English-only, whatever language the visitor picked on the public site. */
export default function AdminLayout() {
  return <ForceLanguage lang="en"><AdminShell /></ForceLanguage>
}

/** Admin shell; also the role guard for /admin/** (redirects to /admin/login). */
function AdminShell() {
  const { user, ready, isAdmin, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => setOpen(false), [location.pathname])

  if (!ready) return <div className="flex min-h-dvh items-center justify-center"><Spinner /></div>
  if (!isAdmin) return <Navigate to={`${paths.admin.login}?next=${encodeURIComponent(location.pathname)}`} replace />

  const out = async () => { await logout(); navigate(paths.admin.login) }
  const sidebar = (
    <div className="flex h-full flex-col bg-navy py-5 text-white">
      <Link to={paths.admin.dashboard} className="mb-6 flex items-center gap-3 px-5">
        <Logo className="w-[96px]" /><span className="text-sm font-semibold uppercase tracking-widest text-white/70">Admin</span>
      </Link>
      <SideNav onNavigate={() => setOpen(false)} />
      <div className="mt-auto space-y-1 px-3">
        <a href="/" target="_blank" rel="noopener" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-white/70 hover:bg-white/10">
          <ExternalLink className="size-4" />View website
        </a>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-mist">
      <aside className="fixed inset-y-0 left-0 hidden w-60 lg:block">{sidebar}</aside>
      <Drawer open={open} onClose={() => setOpen(false)} side="left" className="bg-navy">{sidebar}</Drawer>
      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <button className="flex size-10 items-center justify-center rounded-lg hover:bg-mist lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle className="mr-1" />
            <Link to={paths.admin.profile} className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium hover:bg-mist">
              <UserCircle className="size-5 text-muted" />
              <span className="hidden sm:inline">{user.fullName}</span>
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand">{user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Staff'}</span>
            </Link>
            <button onClick={out} className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-mist hover:text-ink">
              <LogOut className="size-4" /><span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1800px] p-4 sm:p-6 xl:p-8">
          <ErrorBoundary key={location.pathname}><Outlet /></ErrorBoundary>
        </main>
      </div>
    </div>
  )
}

