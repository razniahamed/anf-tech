// Admin API (06 §6). Only admin pages import this module, so it lands in the admin bundle.
import api, { data } from '../apiClient'

const clean = (params) =>
  Object.fromEntries(Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null && v !== ''))

export const dashboardService = {
  summary: () => data(api.get('/admin/dashboard/summary')),
  charts: (days = 30) => data(api.get('/admin/dashboard/charts', { params: { days } })),
  recent: () => data(api.get('/admin/dashboard/recent-orders', { params: { limit: 8 } })),
  attention: () => data(api.get('/admin/dashboard/attention')),
}

/** resource: languages | grades | subjects | terms | product-types | units | subject-offerings */
export const taxonomyService = {
  list: (resource, params) => data(api.get(`/admin/${resource}`, { params: clean(params) })),
  create: (resource, body) => data(api.post(`/admin/${resource}`, body)),
  update: (resource, id, body) => data(api.put(`/admin/${resource}/${id}`, body)),
  setActive: (resource, id, active) => data(api.patch(`/admin/${resource}/${id}/status`, { active })),
  remove: (resource, id) => api.delete(`/admin/${resource}/${id}`),
  image: (resource, id, file) => {
    const fd = new FormData()
    fd.append('file', file)
    return data(api.post(`/admin/${resource}/${id}/image`, fd))
  },
  bulkOfferings: (body) => data(api.post('/admin/subject-offerings/bulk', body)),
}

export const adminProductService = {
  list: (params) => data(api.get('/admin/products', { params: clean(params) })),
  get: (id) => data(api.get(`/admin/products/${id}`)),
  create: (body) => data(api.post('/admin/products', body)),
  update: (id, body) => data(api.put(`/admin/products/${id}`, body)),
  setActive: (id, active) => data(api.patch(`/admin/products/${id}/status`, { active })),
  setFeatured: (id, featured) => data(api.patch(`/admin/products/${id}/featured`, { featured })),
  remove: (id) => api.delete(`/admin/products/${id}`),
  uploadImages: (id, files, onUploadProgress) => {
    const fd = new FormData()
    for (const f of files) fd.append('files', f)
    return data(api.post(`/admin/products/${id}/images`, fd, { onUploadProgress, timeout: 120000 }))
  },
  setCover: (id, imageId) => data(api.put(`/admin/products/${id}/images/${imageId}/cover`)),
  reorderImages: (id, order) => data(api.put(`/admin/products/${id}/images/order`, order)),
  deleteImage: (id, imageId) => data(api.delete(`/admin/products/${id}/images/${imageId}`)),
}

export const inventoryService = {
  list: (params) => data(api.get('/admin/inventory', { params: clean(params) })),
  adjust: (productId, body) => data(api.post(`/admin/inventory/${productId}/adjustments`, body)),
  threshold: (productId, lowStockThreshold) => data(api.patch(`/admin/inventory/${productId}/threshold`, { lowStockThreshold })),
  history: (productId, page = 0) => data(api.get(`/admin/inventory/${productId}/transactions`, { params: { page, size: 15 } })),
}

export const adminOrderService = {
  list: (params) => data(api.get('/admin/orders', { params: clean(params), paramsSerializer: { indexes: null } })),
  get: (id) => data(api.get(`/admin/orders/${id}`)),
  setStatus: (id, body) => data(api.patch(`/admin/orders/${id}/status`, body)),
  setNote: (id, adminNote) => data(api.patch(`/admin/orders/${id}/admin-note`, { adminNote })),
  whatsapp: (id) => data(api.get(`/admin/orders/${id}/whatsapp-message`)),
}

export const customerService = {
  list: (params) => data(api.get('/admin/customers', { params: clean(params) })),
  get: (id) => data(api.get(`/admin/customers/${id}`)),
  orders: (id, page = 0) => data(api.get(`/admin/customers/${id}/orders`, { params: { page } })),
  setActive: (id, active) => data(api.patch(`/admin/customers/${id}/status`, { active })),
  resetPassword: (id, newPassword) => api.post(`/admin/customers/${id}/reset-password`, { newPassword }),
}

export const studentEnquiryService = {
  list: (params) => data(api.get('/admin/student-enquiries', { params: clean(params) })),
  locations: () => data(api.get('/admin/student-enquiries/locations')),
  /** Resolves to { blob, filename } for the .xlsx download. */
  exportExcel: async () => {
    const res = await api.get('/admin/student-enquiries/export', { responseType: 'blob', timeout: 120000 })
    const cd = res.headers['content-disposition'] || ''
    const filename = /filename="?([^";]+)"?/.exec(cd)?.[1] || 'anftech-student-enquiries.xlsx'
    return { blob: res.data, filename }
  },
}

export const adminUserService = {
  list: () => data(api.get('/admin/users')),
  create: (body) => data(api.post('/admin/users', body)),
  update: (id, body) => data(api.put(`/admin/users/${id}`, body)),
  setActive: (id, active) => data(api.patch(`/admin/users/${id}/status`, { active })),
  resetPassword: (id, newPassword) => api.post(`/admin/users/${id}/reset-password`, { newPassword }),
  me: () => data(api.get('/admin/me')),
  updateMe: (body) => data(api.put('/admin/me', body)),
  changePassword: (body) => api.put('/admin/me/password', body),
}

export const adminSettingsService = {
  list: () => data(api.get('/admin/settings')),
  save: (values) => data(api.put('/admin/settings', values)),
  image: (key, file) => {
    const fd = new FormData()
    fd.append('file', file)
    return data(api.post(`/admin/settings/images/${encodeURIComponent(key)}`, fd))
  },
}
