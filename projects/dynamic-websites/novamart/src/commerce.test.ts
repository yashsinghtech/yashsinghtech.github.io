import { describe, expect, it } from 'vitest'
import {
  addCartLine,
  addressSchema,
  canTransition,
  cartTotals,
  checkoutSchema,
  contactSchema,
  orderDeliverySchema,
  orderStatusSchema,
  paymentMethodLabel,
  paymentStatusLabel,
  registerSchema,
  shippingFeePaise,
} from './commerce'
import type { Product, ProductVariant } from './data'

// Unit-test fixtures only. Storefront data comes from the database adapter.
const product: Product = {
  id: 'test-1',
  category_id: 'test-category',
  name: 'Test lamp',
  slug: 'test-lamp',
  description: 'Unit test fixture',
  price_paise: 125050,
  compare_at_price_paise: null,
  stock_quantity: 3,
  image_url: null,
  is_active: true,
  created_at: '2026-01-01',
}

const variant: ProductVariant = {
  id: 'var-1',
  product_id: 'test-1',
  sku: 'LAMP-BLK',
  name: 'Matte Black',
  option_values: { color: 'Black' },
  price_paise: 149900,
  compare_at_price_paise: null,
  stock_quantity: 2,
  is_active: true,
}

describe('cart calculations', () => {
  it('totals quantities and integer paise', () => {
    expect(cartTotals([{ product, quantity: 2 }])).toEqual({ count: 2, subtotal: 250100 })
    expect(cartTotals([])).toEqual({ count: 0, subtotal: 0 })
  })
  it('totals variant prices when variant is selected', () => {
    const lines = addCartLine([], product, 2, variant)
    expect(cartTotals(lines)).toEqual({ count: 2, subtotal: 299800 })
  })
  it('merges lines and caps quantities at available stock', () => {
    const first = addCartLine([], product, 2)
    const merged = addCartLine(first, product, 5)
    expect(merged).toHaveLength(1)
    expect(merged[0].quantity).toBe(3)
    expect(first[0].quantity).toBe(2)
  })
  it('keeps distinct variants as separate cart lines', () => {
    const first = addCartLine([], product, 1, variant)
    const second = addCartLine(first, product, 1, null)
    expect(second).toHaveLength(2)
  })
  it('ignores invalid quantities and unavailable items', () => {
    expect(addCartLine([], product, -1)).toEqual([])
    expect(addCartLine([], product, 1.5)).toEqual([])
    expect(addCartLine([], { ...product, stock_quantity: 0 }, 1)).toEqual([])
  })
  it('calculates shipping fee in integer paise', () => {
    expect(shippingFeePaise(0)).toBe(0)
    expect(shippingFeePaise(99899)).toBe(7900)
    expect(shippingFeePaise(99900)).toBe(0)
  })
})

describe('checkout, address, and registration validation', () => {
  const fields = { name: 'Demo Customer', email: 'demo@example.com', phone: '9876543210', address: '12 Example Road, Pune' }
  it('accepts complete fictional details', () => expect(checkoutSchema.safeParse(fields).success).toBe(true))
  it('rejects invalid contact and address fields', () => {
    expect(checkoutSchema.safeParse({ ...fields, email: 'invalid', phone: '123', address: '' }).success).toBe(false)
  })
  it('validates Indian postal codes and phone numbers on addresses and delivery', () => {
    expect(
      addressSchema.safeParse({
        label: 'Home',
        recipient_name: 'Aarav Sharma',
        phone: '9876543210',
        line1: '24 MG Road',
        line2: '',
        city: 'Pune',
        state: 'Maharashtra',
        postal_code: '411001',
        is_default: true,
      }).success,
    ).toBe(true)
    expect(
      orderDeliverySchema.safeParse({
        customer_name: 'Aarav Sharma',
        customer_email: 'aarav@example.com',
        customer_phone: '9876543210',
        line1: '24 MG Road',
        line2: '',
        city: 'Pune',
        state: 'Maharashtra',
        postal_code: '011001',
        notes: '',
      }).success,
    ).toBe(false)
  })
  it('enforces strong registration passwords', () => {
    expect(registerSchema.safeParse({ full_name: 'Riya', email: 'riya@example.com', password: 'Password1' }).success).toBe(true)
    expect(registerSchema.safeParse({ full_name: 'Riya', email: 'riya@example.com', password: 'short' }).success).toBe(false)
  })
})

describe('order status labels & COD / Order Request', () => {
  it('validates transitions and terminal states', () => {
    expect(canTransition('pending', 'confirmed')).toBe(true)
    expect(canTransition('pending', 'rejected')).toBe(true)
    expect(canTransition('packed', 'shipped')).toBe(true)
    expect(canTransition('shipped', 'out_for_delivery')).toBe(true)
    expect(canTransition('delivered', 'pending')).toBe(false)
    expect(canTransition('rejected', 'processing')).toBe(false)
    expect(canTransition('cancelled', 'processing')).toBe(false)
    expect(orderStatusSchema.safeParse('unknown').success).toBe(false)
  })
  it('never displays paid online labels for COD or Order Request', () => {
    expect(paymentMethodLabel('cod')).toBe('Cash on Delivery (COD)')
    expect(paymentMethodLabel('order_request')).toBe('Order Request (No online payment)')
    expect(paymentStatusLabel('cod_pending')).toContain('Pay on delivery')
    expect(paymentStatusLabel('payment_not_required')).toContain('No online payment required')
  })
  it('validates customer contact inquiries', () => {
    expect(
      contactSchema.safeParse({
        name: 'Aarav',
        email: 'aarav@example.com',
        subject: 'Order help',
        message: 'Could you share delivery estimates for Pune?',
      }).success,
    ).toBe(true)
    expect(contactSchema.safeParse({ name: 'A', email: 'bad', subject: '', message: 'hi' }).success).toBe(false)
  })
})
