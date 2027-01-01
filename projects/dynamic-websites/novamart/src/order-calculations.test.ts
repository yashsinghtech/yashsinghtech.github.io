import { describe, expect, it } from 'vitest'
import { planOrder, type OrderProduct } from './order-calculations'

const product: OrderProduct = {
  id: 'p1', sku: 'NOVA-1', name: 'Demo lamp', price_paise: 129950, stock_quantity: 5, is_active: true,
}
describe('order calculation planning', () => {
  it('snapshots supplied catalog values and calculates integer paise', () => {
    const plan = planOrder([{ product_id: 'p1', quantity: 2 }], [product])
    expect(plan.items[0]).toEqual({
      product_id: 'p1', product_name_snapshot: 'Demo lamp', product_sku_snapshot: 'NOVA-1',
      unit_price_paise: 129950, quantity: 2, line_total_paise: 259900,
    })
    expect(plan.total_paise).toBe(259900)
    expect(plan.inventory).toEqual([{ product_id: 'p1', change_quantity: -2, remaining: 3 }])
    expect(product.stock_quantity).toBe(5)
  })
  it('combines repeated lines before checking stock', () => {
    const lines = [{ product_id: 'p1', quantity: 3 }, { product_id: 'p1', quantity: 3 }]
    expect(() => planOrder(lines, [product])).toThrow('Insufficient stock')
    expect(planOrder(lines.slice(0, 1), [product]).items).toHaveLength(1)
  })
  it('rejects missing, inactive and invalid quantities', () => {
    expect(() => planOrder([], [product])).toThrow()
    expect(() => planOrder([{ product_id: 'missing', quantity: 1 }], [product])).toThrow()
    expect(() => planOrder([{ product_id: 'p1', quantity: 1 }], [{ ...product, is_active: false }])).toThrow()
    expect(() => planOrder([{ product_id: 'p1', quantity: 1.5 }], [product])).toThrow()
  })
  it('rejects invalid prices and arithmetic overflow', () => {
    const lines = [{ product_id: 'p1', quantity: 2 }]
    expect(() => planOrder(lines, [{ ...product, price_paise: -1 }])).toThrow()
    expect(() => planOrder(lines, [{ ...product, price_paise: Number.MAX_SAFE_INTEGER }])).toThrow()
  })
})
