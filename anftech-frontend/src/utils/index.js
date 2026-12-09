// Shared utilities (08 §9: prices "Rs. 1,234.00", dates "26 Nov 2026, 10:20 AM" in Asia/Colombo).
import { DISTRICTS } from './constants'

const lkr = new Intl.NumberFormat('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const formatLKR = (n) => `Rs. ${lkr.format(Number(n ?? 0))}`

const dt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Colombo',
})
const d = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Colombo' })
export const formatDateTime = (v) => (v ? dt.format(new Date(v)).replace(' am', ' AM').replace(' pm', ' PM') : '')
export const formatDate = (v) => (v ? d.format(new Date(v)) : '')

/** Any Sri Lankan mobile (94773664619, +94773664619, 0773664619) → "+94 77 366 4619"; other values unchanged. */
export function formatPhone(v) {
  const digits = String(v || '').replace(/\D/g, '')
  const m = digits.match(/^(?:94|0)?(7\d)(\d{3})(\d{4})$/)
  return m ? `+94 ${m[1]} ${m[2]} ${m[3]}` : String(v || '')
}
/** tel: link without spaces, e.g. "tel:+94773664619". */
export const telHref = (v) => `tel:${String(v || '').replace(/[^\d+]/g, '')}`

/** wa.me link; `number` in any format (digits are kept), optional pre-filled message. */
export const whatsappHref = (number, text) => {
  const digits = String(number || '').replace(/\D/g, '').replace(/^0(?=7\d{8}$)/, '94')
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

/** The ready-made WhatsApp enquiry a visitor sends about one book (kept in English for the shop). */
export const bookEnquiryMessage = (product) => [
  'Hello ANF Tech,',
  '',
  'I am interested in purchasing this book.',
  '',
  `Book Name: ${product.name}`,
  `Price: ${formatLKR(product.price)}`,
  '',
  'Please provide further details.',
].join('\n')

// ---- validators (mirror backend rules, 06 §1.5)
export const SL_PHONE = /^(?:\+94|94|0)?7\d{8}$/
export const isPhone = (v) => SL_PHONE.test(String(v || '').replace(/[\s-]/g, ''))
export const isEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v || ''))
export const isPassword = (v) => /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(String(v || ''))
export const isDistrict = (v) => DISTRICTS.includes(v)

export function validate(values, rules) {
  const errors = {}
  for (const [field, checks] of Object.entries(rules)) {
    for (const [ok, message] of checks) {
      if (!ok(values[field], values)) { errors[field] = message; break }
    }
  }
  return errors
}
export const required = (msg) => [(v) => String(v ?? '').trim().length > 0, msg]

// ---- safe storage (private mode / blocked storage never breaks the app)
export const storage = {
  get(key, fallback = null, session = false) {
    try {
      const raw = (session ? sessionStorage : localStorage).getItem(key)
      return raw == null ? fallback : JSON.parse(raw)
    } catch { return fallback }
  },
  set(key, value, session = false) {
    try { (session ? sessionStorage : localStorage).setItem(key, JSON.stringify(value)) } catch { /* ignore */ }
  },
  remove(key, session = false) {
    try { (session ? sessionStorage : localStorage).removeItem(key) } catch { /* ignore */ }
  },
}

export const cx = (...c) => c.filter(Boolean).join(' ')
