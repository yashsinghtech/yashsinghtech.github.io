import { z } from 'zod'
import type { Product } from './data'

export type CartLine = { product: Product; quantity: number }
export const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name of at least 2 characters.').max(100),
  email: z.email('Enter a valid email address.'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number.'),
  address: z.string().trim().min(10, 'Enter a demo address of at least 10 characters.').max(300),
})
export type CheckoutFields = z.infer<typeof checkoutSchema>

export function cartTotals(lines: CartLine[]) {
  return lines.reduce((total, line) => ({
    count: total.count + line.quantity,
    subtotal: total.subtotal + line.product.price_paise * line.quantity,
  }), { count: 0, subtotal: 0 })
}
export function addCartLine(lines: CartLine[], product: Product, quantity: number): CartLine[] {
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(product.stock_quantity)) return lines
  const existing = lines.find(line => line.product.id === product.id)
  const next = Math.min((existing?.quantity ?? 0) + quantity, product.stock_quantity)
  if (next <= 0) return lines
  return existing ? lines.map(line => line.product.id === product.id ? { product, quantity: next } : line)
    : [...lines, { product, quantity: next }]
}
export const orderStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const
export type OrderStatus = typeof orderStatuses[number]
export const orderStatusSchema = z.enum(orderStatuses)
const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'],
  shipped: ['delivered'], delivered: [], cancelled: [],
}
export function canTransition(from: OrderStatus, to: OrderStatus) {
  return transitions[from].includes(to)
}
