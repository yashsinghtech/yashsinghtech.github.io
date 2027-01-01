import { describe, expect, it } from 'vitest'
import { addCartLine, canTransition, cartTotals, checkoutSchema, orderStatusSchema } from './commerce'
import type { Product } from './data'

// Unit-test fixtures only. Storefront data comes from the database adapter.
const product: Product = {
  id: 'test-1', category_id: 'test-category', name: 'Test lamp', slug: 'test-lamp',
  description: 'Unit test fixture', price_paise: 125050, compare_at_price_paise: null,
  stock_quantity: 3, image_url: null, is_active: true, created_at: '2026-01-01',
}
describe('cart calculations', () => {
  it('totals quantities and integer paise', () => {
    expect(cartTotals([{ product, quantity: 2 }])).toEqual({ count: 2, subtotal: 250100 })
    expect(cartTotals([])).toEqual({ count: 0, subtotal: 0 })
  })
  it('merges lines and caps quantities at available stock', () => {
    const first = addCartLine([], product, 2)
    const merged = addCartLine(first, product, 5)
    expect(merged).toHaveLength(1)
    expect(merged[0].quantity).toBe(3)
    expect(first[0].quantity).toBe(2)
  })
  it('ignores invalid quantities and unavailable items', () => {
    expect(addCartLine([], product, -1)).toEqual([])
    expect(addCartLine([], product, 1.5)).toEqual([])
    expect(addCartLine([], { ...product, stock_quantity: 0 }, 1)).toEqual([])
  })
})
describe('demo checkout fields', () => {
  const fields = { name: 'Demo Customer', email: 'demo@example.com', phone: '9876543210', address: '12 Example Road, Pune' }
  it('accepts complete fictional details', () => expect(checkoutSchema.safeParse(fields).success).toBe(true))
  it('rejects invalid contact and address fields', () => {
    expect(checkoutSchema.safeParse({ ...fields, email: 'invalid', phone: '123', address: '' }).success).toBe(false)
  })
})
describe('order status labels', () => {
  it('validates transitions and terminal states', () => {
    expect(canTransition('pending', 'processing')).toBe(true)
    expect(canTransition('delivered', 'pending')).toBe(false)
    expect(canTransition('cancelled', 'processing')).toBe(false)
    expect(orderStatusSchema.safeParse('unknown').success).toBe(false)
  })
})
