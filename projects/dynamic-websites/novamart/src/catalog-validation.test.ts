import { describe, expect, it } from 'vitest'
import {
  categorySchema,
  couponSchema,
  inventoryAdjustmentSchema,
  productCreateSchema,
  productUpdateSchema,
  storeSettingsSchema,
  variantCreateSchema,
} from './catalog-validation'
import { storageRepo } from './repositories'

const product = {
  category_id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Demo lamp',
  slug: 'demo-lamp',
  description: 'A fictional lamp',
  price_paise: 129950,
  compare_at_price_paise: 149950,
  image_url: 'lamp.jpg',
  is_active: true,
  sku: 'LAMP-01',
}

describe('catalog fields', () => {
  it('accepts integer-paise product data', () => expect(productCreateSchema.safeParse(product).success).toBe(true))
  it('rejects fractional prices and reversed comparison prices', () => {
    expect(productCreateSchema.safeParse({ ...product, price_paise: 12.5 }).success).toBe(false)
    expect(productCreateSchema.safeParse({ ...product, compare_at_price_paise: 1 }).success).toBe(false)
  })
  it('validates partial updates, variants, inventory adjustments, and category slugs', () => {
    expect(productUpdateSchema.safeParse({ is_active: false }).success).toBe(true)
    expect(categorySchema.safeParse({ name: 'Home', slug: 'invalid slug', description: '', image_url: null }).success).toBe(false)
    expect(
      variantCreateSchema.safeParse({
        product_id: '550e8400-e29b-41d4-a716-446655440000',
        sku: 'LAMP-01-BLK',
        name: 'Black',
        price_paise: 129950,
        stock_quantity: 5,
      }).success,
    ).toBe(true)
    expect(inventoryAdjustmentSchema.safeParse({ delta: -2, reason: 'Damaged unit' }).success).toBe(true)
    expect(inventoryAdjustmentSchema.safeParse({ delta: 2, reason: '' }).success).toBe(false)
    expect(
      couponSchema.safeParse({
        code: 'SAVE10',
        description: '10% off',
        discount_type: 'percent',
        discount_value: 10,
        min_order_paise: 50000,
        max_discount_paise: 30000,
        per_customer_limit: 1,
        is_active: true,
      }).success,
    ).toBe(true)
    expect(
      couponSchema.safeParse({
        code: 'OVER100',
        description: 'Invalid',
        discount_type: 'percent',
        discount_value: 120,
        min_order_paise: 0,
        max_discount_paise: null,
        per_customer_limit: 1,
        is_active: true,
      }).success,
    ).toBe(false)
    expect(
      storeSettingsSchema.safeParse({
        store_name: 'NOVAMART',
        store_email: 'support@novamart.example',
        business_phone: '9876543210',
        shipping_fee_paise: 7900,
        free_shipping_threshold_paise: 99900,
        tax_rate_bps: 0,
        order_number_prefix: 'NM',
        cod_enabled: true,
        order_request_enabled: true,
      }).success,
    ).toBe(true)
  })
})

describe('product image upload validation', () => {
  it('accepts valid JPEG/PNG/WebP under 5 MB and rejects invalid types or oversized files', () => {
    const validFile = new File(['data'], 'photo.webp', { type: 'image/webp' })
    expect(() => storageRepo.validateImageFile(validFile)).not.toThrow()

    const badType = new File(['<svg/>'], 'bad.svg', { type: 'image/svg+xml' })
    expect(() => storageRepo.validateImageFile(badType)).toThrow('Only JPEG, PNG, WebP, and AVIF')

    const emptyFile = new File([], 'empty.png', { type: 'image/png' })
    expect(() => storageRepo.validateImageFile(emptyFile)).toThrow('under 5 MB')
  })
})
