export const ORDER_STATUSES = [
  'PENDING', 'CONTACTED', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY', 'DELIVERED', 'CANCELLED',
]

export const ORDER_STATUS = {
  PENDING: { label: 'Pending', cls: 'bg-gray-100 text-gray-700' },
  CONTACTED: { label: 'Contacted', cls: 'bg-brand-50 text-brand' },
  CONFIRMED: { label: 'Confirmed', cls: 'bg-brand text-white' },
  PROCESSING: { label: 'Processing', cls: 'bg-brand-bright text-white' },
  READY_FOR_DELIVERY: { label: 'Ready for Delivery', cls: 'bg-amber-50 text-warning' },
  DELIVERED: { label: 'Delivered', cls: 'bg-green-50 text-success' },
  CANCELLED: { label: 'Cancelled', cls: 'bg-red-50 text-danger' },
}

export const STOCK = {
  IN_STOCK: { label: 'In stock', dot: 'bg-success', text: 'text-success' },
  LOW_STOCK: { label: 'Low stock', dot: 'bg-warning', text: 'text-warning' },
  OUT_OF_STOCK: { label: 'Out of stock', dot: 'bg-danger', text: 'text-danger' },
}

export const DISTRICTS = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna',
  'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala',
  'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
]

export const MAX_QTY = 99

/**
 * Official ANF TECH contact details (+94 77 366 4619, anftech.edu@gmail.com). The live values come from
 * Admin → Settings (website_settings table); these are only the fallback used when a
 * setting is empty or the settings API cannot be reached.
 */
export const OFFICIAL_CONTACT = {
  'contact.whatsapp_number': '94773664619', // wa.me format: digits only, no + or spaces
  'contact.phone': '+94 77 366 4619',
  'contact.email': 'anftech.edu@gmail.com',
  'contact.address': 'Old Kalmunai Road, Kattankudy, Batticaloa, Sri Lanka.',
}
