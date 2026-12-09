export const paths = {
  home: '/',
  browse: (lang, grade, subject, term) => ['/browse', lang, grade, subject, term].filter(Boolean).join('/'),
  product: (slug) => `/products/${slug}`,
  search: (q) => (q ? `/search?q=${encodeURIComponent(q)}` : '/search'),
  cart: '/cart',
  checkout: '/checkout',
  confirmation: '/order-confirmation',
  login: (next) => (next ? `/login?next=${encodeURIComponent(next)}` : '/login'),
  signup: '/signup',
  account: '/account',
  myOrders: '/account/orders',
  myOrder: (n) => `/account/orders/${n}`,
  about: '/about',
  contact: '/contact',
  admin: {
    login: '/admin/login',
    dashboard: '/admin',
    orders: '/admin/orders',
    order: (id) => `/admin/orders/${id}`,
    products: '/admin/products',
    newProduct: '/admin/products/new',
    product: (id) => `/admin/products/${id}`,
    inventory: '/admin/inventory',
    catalog: (tab = 'languages') => `/admin/catalog/${tab}`,
    customers: '/admin/customers',
    customer: (id) => `/admin/customers/${id}`,
    studentEnquiries: '/admin/student-enquiries',
    users: '/admin/users',
    settings: '/admin/settings',
    profile: '/admin/profile',
  },
}

// "Continue where you left off" (08 §11)
const LAST = 'anf.lastBrowse'
export const lastBrowse = {
  get() { try { return JSON.parse(localStorage.getItem(LAST)) } catch { return null } },
  set(v) { try { localStorage.setItem(LAST, JSON.stringify(v)) } catch { /* ignore */ } },
}
