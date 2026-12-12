import { Link, Outlet, useLocation } from 'react-router'
import { BookOpenCheck, GraduationCap, Languages } from 'lucide-react'
import { Logo } from '../components/ui'
import { PageTransition, RevealGroup, RevealItem } from '../components/motion'
import { useI18n } from '../i18n'
import { ThemeToggle } from '../components/theme'

/**
 * Split layout for login / signup / admin login: brand panel on the left (desktop),
 * form card on the right.
 */
export default function AuthLayout() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/admin')
  const facts = [
    { icon: Languages, title: t('home.factMediums'), sub: t('home.factMediumsSub') },
    { icon: GraduationCap, title: t('home.factGrades'), sub: t('home.factGradesSub') },
    { icon: BookOpenCheck, title: t('home.factTerms'), sub: t('home.factTermsSub') },
  ]
  return (
    <div className="grid min-h-dvh bg-mist lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* brand panel */}
      <aside className="relative isolate hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col xl:p-16">
        <div className="bg-grid-dark mask-radial pointer-events-none absolute inset-0 -z-10" aria-hidden />
        <div className="pointer-events-none absolute -left-24 top-1/3 -z-10 size-[30rem] animate-drift rounded-full bg-brand/40 blur-[120px]" aria-hidden />
        <Link to="/" className="w-fit"><Logo priority className="w-[120px]" /></Link>
        <div className="mt-auto">
          <h2 className="max-w-md font-display text-[34px] font-extrabold leading-[1.15] tracking-tight text-white xl:text-[40px]">
            {isAdmin ? 'ANF Tech Admin' : t('home.heroTitle')}
          </h2>
          {!isAdmin && (
            <RevealGroup as="ul" className="mt-10 space-y-4">
              {facts.map(({ icon: Icon, title, sub }) => (
                <RevealItem as="li" key={title} className="flex items-center gap-4">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15"><Icon className="size-5" /></span>
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-sm text-white/60">{sub}</span>
                  </span>
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </div>
        <p className="mt-12 text-xs text-white/40">© {new Date().getFullYear()} ANF TECH</p>
      </aside>

      {/* form */}
      <div className="relative flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6"><ThemeToggle className="bg-surface" /></div>
        <div className="bg-grid mask-radial pointer-events-none absolute inset-0 opacity-60 lg:hidden" aria-hidden />
        <PageTransition className="relative w-full max-w-md">
          {/* the "server is waking up" notice appears here, above the form, so it never covers the logo or fields */}
          <div id="server-status-slot" />
          <div className="rounded-[28px] bg-surface p-6 shadow-float ring-1 ring-line sm:p-9">
            <Link to="/" className="mx-auto mb-7 block w-fit lg:hidden"><Logo priority className="w-[110px]" /></Link>
            <Outlet />
          </div>
          <p className="mt-6 text-center text-sm text-muted"><Link to="/" className="font-medium transition hover:text-brand">{t('auth.backToShop')}</Link></p>
        </PageTransition>
      </div>
    </div>
  )
}
