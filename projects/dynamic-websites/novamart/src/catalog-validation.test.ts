import { describe, expect, it } from 'vitest'
import { categorySchema, productCreateSchema, productUpdateSchema } from './catalog-validation'

const product = {
  category_id: '550e8400-e29b-41d4-a716-446655440000', name: 'Demo lamp', slug: 'demo-lamp',
  description: 'A fictional lamp', price_paise: 129950, compare_at_price_paise: 149950,
  image_url: 'lamp.jpg', is_active: true, sku: 'LAMP-01',
}
describe('catalog fields', () => {
  it('accepts integer-paise product data', () => expect(productCreateSchema.safeParse(product).success).toBe(true))
  it('rejects fractional prices and reversed comparison prices', () => {
    expect(productCreateSchema.safeParse({ ...product, price_paise: 12.5 }).success).toBe(false)
    expect(productCreateSchema.safeParse({ ...product, compare_at_price_paise: 1 }).success).toBe(false)
  })
  it('validates partial updates and category slugs', () => {
    expect(productUpdateSchema.safeParse({ is_active: false }).success).toBe(true)
    expect(categorySchema.safeParse({ name: 'Home', slug: 'invalid slug', description: '', image_url: null }).success).toBe(false)
  })
})
