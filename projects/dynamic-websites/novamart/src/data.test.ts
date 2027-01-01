import { describe, expect, it } from 'vitest'
import { clampQuantity, money, productImages } from './data'

describe('display calculations', () => {
  it('formats integer paise in INR', () => {
    expect(money(129900)).toContain('1,299')
    expect(money(12550)).toContain('125.50')
  })
  it('limits a guest quantity to available stock', () => {
    expect(clampQuantity(12, 4)).toBe(4)
    expect(clampQuantity(-1, 4)).toBe(0)
    expect(clampQuantity(2.8, 4)).toBe(2)
    expect(clampQuantity(1, 0)).toBe(0)
  })
})

describe('product image selection', () => {
  it('preserves the primary image and removes duplicate gallery entries', () => {
    const images = productImages({ image_url: 'lamp.jpg', image_urls: ['lamp.jpg', 'lamp-side.jpg', ''] })
    expect(images).toHaveLength(2)
    expect(images[0]).toContain('images/lamp.jpg')
    expect(images[1]).toContain('images/lamp-side.jpg')
  })
  it('handles products without imagery', () => {
    expect(productImages({ image_url: null, image_urls: null })).toEqual([])
  })
})
