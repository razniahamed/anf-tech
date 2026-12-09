import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation } from 'react-router'
import CustomerLayout from '../layouts/CustomerLayout'
import AuthLayout from '../layouts/AuthLayout'
import { Spinner } from '../components/ui'
import { useAuth } from '../context/AppProviders'
import { paths } from './paths'

// Customer pages (lazy, one chunk per page)
const HomePage = lazy(() => import('../pages/customer/HomePage'))
const BrowsePages = () => import('../pages/customer/browse/BrowsePages')
const LanguageSelectPage = lazy(() => BrowsePages().then((m) => ({ default: m.LanguageSelectPage })))
const GradeSelectPage = lazy(() => BrowsePages().then((m) => ({ default: m.GradeSelectPage })))
const SubjectSelectPage = lazy(() => BrowsePages().then((m) => ({ default: m.SubjectSelectPage })))
const TermSelectPage = lazy(() => BrowsePages().then((m) => ({ default: m.TermSelectPage })))
const MaterialsPage = lazy(() => import('../pages/customer/browse/MaterialsPage'))
const SearchPage = lazy(() => import('../pages/customer/SearchPage'))
const ProductDetailsPage = lazy(() => import('../pages/customer/ProductDetailsPage'))
const CartPage = lazy(() => import('../pages/customer/CartPage'))
const CheckoutPage = lazy(() => import('../pages/customer/CheckoutPage'))
const OrderConfirmationPage = lazy(() => import('../pages/customer/OrderConfirmationPage'))
const AuthPages = () => import('../pages/customer/auth/AuthPages')
const LoginPage = lazy(() => AuthPages().then((m) => ({ default: m.LoginPage })))
const SignupPage = lazy(() => AuthPages().then((m) => ({ default: m.SignupPage })))
const AccountPages = () => import('../pages/customer/account/AccountPages')
const AccountPage = lazy(() => AccountPages().then((m) => ({ default: m.AccountPage })))
const MyOrdersPage = lazy(() => AccountPages().then((m) => ({ default: m.MyOrdersPage })))
const MyOrderDetailsPage = lazy(() => AccountPages().then((m) => ({ default: m.MyOrderDetailsPage })))
const ContentPages = () => import('../pages/customer/ContentPages')
const AboutPage = lazy(() => ContentPages().then((m) => ({ default: m.AboutPage })))
const ContactPage = lazy(() => ContentPages().then((m) => ({ default: m.ContactPage })))
const NotFoundPage = lazy(() => ContentPages().then((m) => ({ default: m.NotFoundPage })))

// Admin (never downloaded by customers)
const AdminLayout = lazy(() => import('../layouts/AdminLayout'))
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage'))
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'))
const CatalogPage = lazy(() => import('../pages/admin/catalog/CatalogPage'))
const ProductsPage = lazy(() => import('../pages/admin/products/ProductsPage'))
const ProductFormPage = lazy(() => import('../pages/admin/products/ProductFormPage'))
const InventoryPage = lazy(() => import('../pages/admin/InventoryPage'))
const OrdersPage = lazy(() => import('../pages/admin/orders/OrdersPage'))
const OrderDetailsPage = lazy(() => import('../pages/admin/orders/OrderDetailsPage'))
const CustomerPages = () => import('../pages/admin/customers/CustomerPages')
const CustomersPage = lazy(() => CustomerPages().then((m) => ({ default: m.CustomersPage })))
const CustomerDetailsPage = lazy(() => CustomerPages().then((m) => ({ default: m.CustomerDetailsPage })))
const StudentEnquiriesPage = lazy(() => import('../pages/admin/StudentEnquiriesPage'))
const AdminMisc = () => import('../pages/admin/AdminMiscPages')
const AdminUsersPage = lazy(() => AdminMisc().then((m) => ({ default: m.AdminUsersPage })))
const SettingsPage = lazy(() => AdminMisc().then((m) => ({ default: m.SettingsPage })))
const AdminProfilePage = lazy(() => AdminMisc().then((m) => ({ default: m.AdminProfilePage })))

const Fallback = () => <div className="flex min-h-[50vh] items-center justify-center"><Spinner /></div>
const S = ({ children }) => <Suspense fallback={<Fallback />}>{children}</Suspense>
const page = (C) => <S><C /></S>

function RequireCustomer() {
  const { ready, isCustomer } = useAuth()
  const loc = useLocation()
  if (!ready) return <Fallback />
  return isCustomer ? <Outlet /> : <Navigate to={paths.login(loc.pathname)} replace />
}

function RequireSuperAdmin() {
  const { isSuperAdmin } = useAuth()
  return isSuperAdmin ? <Outlet /> : <Navigate to={paths.admin.dashboard} replace />
}

const router = createBrowserRouter([
  {
    element: <CustomerLayout />,
    children: [
      { index: true, element: page(HomePage) },
      { path: 'browse', element: page(LanguageSelectPage) },
      { path: 'browse/:language', element: page(GradeSelectPage) },
      { path: 'browse/:language/:grade', element: page(SubjectSelectPage) },
      { path: 'browse/:language/:grade/:subject', element: page(TermSelectPage) },
      { path: 'browse/:language/:grade/:subject/:term', element: page(MaterialsPage) },
      { path: 'search', element: page(SearchPage) },
      { path: 'products/:slug', element: page(ProductDetailsPage) },
      { path: 'cart', element: page(CartPage) },
      { path: 'checkout', element: page(CheckoutPage) },
      { path: 'order-confirmation', element: page(OrderConfirmationPage) },
      { path: 'about', element: page(AboutPage) },
      { path: 'contact', element: page(ContactPage) },
      {
        element: <RequireCustomer />,
        children: [
          { path: 'account', element: page(AccountPage) },
          { path: 'account/orders', element: page(MyOrdersPage) },
          { path: 'account/orders/:orderNumber', element: page(MyOrderDetailsPage) },
        ],
      },
      { path: '*', element: page(NotFoundPage) },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: 'login', element: page(LoginPage) },
      { path: 'signup', element: page(SignupPage) },
      { path: 'admin/login', element: page(AdminLoginPage) },
    ],
  },
  {
    path: 'admin',
    element: <S><AdminLayout /></S>,
    children: [
      { index: true, element: page(DashboardPage) },
      { path: 'orders', element: page(OrdersPage) },
      { path: 'orders/:id', element: page(OrderDetailsPage) },
      { path: 'products', element: page(ProductsPage) },
      { path: 'products/new', element: page(ProductFormPage) },
      { path: 'products/:id', element: page(ProductFormPage) },
      { path: 'inventory', element: page(InventoryPage) },
      { path: 'catalog', element: <Navigate to="languages" replace /> },
      { path: 'catalog/:tab', element: page(CatalogPage) },
      { path: 'customers', element: page(CustomersPage) },
      { path: 'customers/:id', element: page(CustomerDetailsPage) },
      { path: 'student-enquiries', element: page(StudentEnquiriesPage) },
      { path: 'profile', element: page(AdminProfilePage) },
      {
        element: <RequireSuperAdmin />,
        children: [
          { path: 'users', element: page(AdminUsersPage) },
          { path: 'settings', element: page(SettingsPage) },
        ],
      },
      { path: '*', element: <Navigate to="/admin" replace /> },
    ],
  },
])

export default function AppRouter() {
  return <RouterProvider router={router} />
}
