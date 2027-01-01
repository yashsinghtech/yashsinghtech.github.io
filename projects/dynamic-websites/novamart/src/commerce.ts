import { z } from 'zod'
import type { Product, ProductVariant } from './data'

export type CartLine = {
  product: Product
  variant?: ProductVariant | null
  quantity: number
}

export const FREE_SHIPPING_THRESHOLD_PAISE = 99900
export const STANDARD_SHIPPING_PAISE = 7900

export function shippingFeePaise(
  subtotalPaise: number,
  thresholdPaise = FREE_SHIPPING_THRESHOLD_PAISE,
  feePaise = STANDARD_SHIPPING_PAISE,
): number {
  if (!Number.isSafeInteger(subtotalPaise) || subtotalPaise <= 0) return 0
  return subtotalPaise >= thresholdPaise ? 0 : feePaise
}

export function lineKey(productId: string, variantId?: string | null): string {
  return `${productId}:${variantId || 'base'}`
}

export function lineUnitPricePaise(line: Pick<CartLine, 'product' | 'variant'>): number {
  return line.variant ? line.variant.price_paise : line.product.price_paise
}

export function lineMaxStock(line: Pick<CartLine, 'product' | 'variant'>): number {
  return line.variant ? line.variant.stock_quantity : line.product.stock_quantity
}

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name of at least 2 characters.').max(100),
  email: z.email('Enter a valid email address.'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number.'),
  address: z.string().trim().min(10, 'Enter a demo address of at least 10 characters.').max(300),
})
export type CheckoutFields = z.infer<typeof checkoutSchema>

export const addressSchema = z.object({
  label: z.string().trim().min(1, 'Enter an address label (e.g. Home, Office).').max(60),
  recipient_name: z.string().trim().min(2, 'Enter recipient name (at least 2 characters).').max(120),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  line1: z.string().trim().min(3, 'Enter street address / house details.').max(240),
  line2: z.string().trim().max(240),
  city: z.string().trim().min(2, 'Enter a valid city name.').max(100),
  state: z.string().trim().min(2, 'Enter a valid state name.').max(100),
  postal_code: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian PIN code.'),
  is_default: z.boolean(),
})
export type AddressFields = z.infer<typeof addressSchema>

export const orderDeliverySchema = z.object({
  customer_name: z.string().trim().min(2, 'Enter a recipient name of at least 2 characters.').max(120),
  customer_email: z.email('Enter a valid email address.'),
  customer_phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  line1: z.string().trim().min(3, 'Enter street address / house details.').max(240),
  line2: z.string().trim().max(240),
  city: z.string().trim().min(2, 'Enter a valid city name.').max(100),
  state: z.string().trim().min(2, 'Enter a valid state name.').max(100),
  postal_code: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian PIN code.'),
  notes: z.string().trim().max(300),
})
export type OrderDeliveryFields = z.infer<typeof orderDeliverySchema>

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Enter your full name (at least 2 characters).').max(120),
  phone: z
    .string()
    .trim()
    .refine(val => val === '' || /^[6-9]\d{9}$/.test(val), 'Enter a valid 10-digit Indian mobile number or leave blank.'),
})
export type ProfileFields = z.infer<typeof profileSchema>

export const loginSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
})
export type LoginFields = z.infer<typeof loginSchema>

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Enter your name (at least 2 characters).').max(120),
  email: z.email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(100)
    .regex(/[A-Za-z]/, 'Include at least one letter.')
    .regex(/\d/, 'Include at least one number.'),
})
export type RegisterFields = z.infer<typeof registerSchema>

export const forgotPasswordSchema = z.object({
  email: z.email('Enter a valid email address.'),
})

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(100)
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/\d/, 'Include at least one number.'),
    confirmPassword: z.string(),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name (at least 2 characters).').max(120),
  email: z.email('Enter a valid email address.'),
  subject: z.string().trim().min(2, 'Enter a subject.').max(160),
  message: z.string().trim().min(10, 'Enter a message of at least 10 characters.').max(3000),
})
export type ContactFields = z.infer<typeof contactSchema>

export function cartTotals(lines: CartLine[]) {
  return lines.reduce(
    (total, line) => ({
      count: total.count + line.quantity,
      subtotal: total.subtotal + lineUnitPricePaise(line) * line.quantity,
    }),
    { count: 0, subtotal: 0 },
  )
}

export function addCartLine(
  lines: CartLine[],
  product: Product,
  quantity: number,
  variant: ProductVariant | null = null,
): CartLine[] {
  const stock = variant ? variant.stock_quantity : product.stock_quantity
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(stock)) return lines
  const targetKey = lineKey(product.id, variant?.id)
  const existing = lines.find(line => lineKey(line.product.id, line.variant?.id) === targetKey)
  const next = Math.min((existing?.quantity ?? 0) + quantity, stock)
  if (next <= 0) return lines
  const nextLine: CartLine = variant ? { product, variant, quantity: next } : { product, quantity: next }
  return existing
    ? lines.map(line => (lineKey(line.product.id, line.variant?.id) === targetKey ? nextLine : line))
    : [...lines, nextLine]
}

export const orderStatuses = [
  'pending',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'rejected',
  'cancelled',
] as const
export type OrderStatus = typeof orderStatuses[number]
export const orderStatusSchema = z.enum(orderStatuses)

export type CheckoutPaymentMethod = 'cod' | 'order_request' | 'demo_manual'
export type OrderPaymentStatus =
  | 'cod_pending'
  | 'cod_collected'
  | 'payment_not_required'
  | 'demo_pending'
  | 'demo_confirmed'

export function paymentMethodLabel(method: CheckoutPaymentMethod | string): string {
  if (method === 'cod') return 'Cash on Delivery (COD)'
  if (method === 'order_request') return 'Order Request (No online payment)'
  return 'Manual / Demo Order'
}

export function paymentStatusLabel(status: OrderPaymentStatus | string): string {
  if (status === 'cod_pending') return 'Cash on Delivery — Pay on delivery'
  if (status === 'cod_collected') return 'Cash on Delivery — Cash collected'
  if (status === 'payment_not_required') return 'Order Request — No online payment required'
  if (status === 'demo_confirmed') return 'Manual confirmation recorded'
  return 'Pending confirmation'
}

const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['confirmed', 'processing', 'rejected', 'cancelled'],
  confirmed: ['processing', 'packed', 'rejected', 'cancelled'],
  processing: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: [],
  rejected: [],
  cancelled: [],
}

export function canTransition(from: OrderStatus, to: OrderStatus) {
  return transitions[from].includes(to)
}

export function allowedNextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return transitions[from]
}
