import { Link, Outlet } from 'react-router'
import { Logo } from '../components/ui'
import { PageTransition } from '../components/motion'
import { useI18n } from '../i18n'

export default function AuthLayout() {
  const { t } = useI18n()
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-black via-[#06123f] to-brand px-4 py-10">
      <PageTransition className="w-full max-w-md">
        <div className="rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
          <Link to="/" className="mx-auto mb-6 block w-fit"><Logo priority className="w-[160px] sm:w-[180px]" /></Link>
          <Outlet />
        </div>
        <p className="mt-4 text-center text-sm text-white/70"><Link to="/" className="hover:text-white hover:underline">{t('auth.backToShop')}</Link></p>
      </PageTransition>
    </div>
  )
}
