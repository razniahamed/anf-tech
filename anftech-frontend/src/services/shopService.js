// Customer-facing API: auth, catalogue, cart, orders, account, settings (06 §2–5).
import api, { data } from './apiClient'

const clean = (params) =>
  Object.fromEntries(Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null && v !== ''))

export const authService = {
  me: () => data(api.get('/auth/me')),
  login: (body) => data(api.post('/auth/login', body)),
  adminLogin: (body) => data(api.post('/admin/auth/login', body)),
  register: (body) => data(api.post('/auth/register', body)),
  logout: () => api.post('/auth/logout'),
}

export const catalogService = {
  home: () => data(api.get('/home')),
  languages: () => data(api.get('/languages')),
  grades: (language) => data(api.get('/grades', { params: clean({ language }) })),
  subjects: (language, grade) => data(api.get('/subjects', { params: { language, grade } })),
  terms: (language, grade, subject) => data(api.get('/terms', { params: { language, grade, subject } })),
  productTypes: () => data(api.get('/product-types')),
  materials: (params) => data(api.get('/browse/materials', { params: clean(params) })),
}

export const productService = {
  search: (params) => data(api.get('/products', { params: clean(params) })),
  get: (slug) => data(api.get(`/products/${encodeURIComponent(slug)}`)),
  related: (slug) => data(api.get(`/products/${encodeURIComponent(slug)}/related`)),
  suggest: (q, signal) => data(api.get('/products/suggest', { params: { q }, signal })),
}

export const cartService = {
  validate: (items) => data(api.post('/cart/validate', { items })),
  get: () => data(api.get('/cart')),
  add: (productId, quantity) => data(api.post('/cart/items', { productId, quantity })),
  update: (itemId, quantity) => data(api.put(`/cart/items/${itemId}`, { quantity })),
  remove: (itemId) => data(api.delete(`/cart/items/${itemId}`)),
  clear: () => api.delete('/cart'),
  merge: (items) => data(api.post('/cart/merge', { items })),
}

export const orderService = {
  place: (body) => data(api.post('/orders', body)),
}

export const accountService = {
  profile: () => data(api.get('/account/profile')),
  updateProfile: (body) => data(api.put('/account/profile', body)),
  updateAddress: (body) => data(api.put('/account/address', body)),
  changePassword: (body) => api.put('/account/password', body),
  orders: (page = 0) => data(api.get('/account/orders', { params: { page, size: 10 } })),
  order: (orderNumber) => data(api.get(`/account/orders/${encodeURIComponent(orderNumber)}`)),
}

// Student popup (optional, no account): resolves only once the server has saved the record.
export const enquiryService = {
  submit: (body) => data(api.post('/student-enquiries', body)),
}

export const settingsService = {
  public: () => data(api.get('/settings/public')),
}
