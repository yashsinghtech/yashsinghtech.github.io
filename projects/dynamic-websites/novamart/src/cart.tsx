import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { clampQuantity, type Product } from './data'

type Line = { product: Product; quantity: number }
type CartState = {
  lines: Line[]; count: number; subtotal: number
  add: (product: Product, quantity: number) => void
  update: (id: string, quantity: number) => void
  remove: (id: string) => void
}
const CartContext = createContext<CartState | null>(null)
const storageKey = 'novamart-guest-cart-v1'
function readCart(): Line[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (!Array.isArray(value)) return []
    return value.filter((line): line is Line => Boolean(line && typeof line.product?.id === 'string'
      && typeof line.product.name === 'string' && Number.isInteger(line.product.price_paise)
      && Number.isInteger(line.product.stock_quantity) && Number.isInteger(line.quantity)
      && line.quantity > 0 && line.quantity <= line.product.stock_quantity))
  } catch { return [] }
}
export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>(readCart)
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(lines)) } catch { /* Storage may be unavailable. */ } }, [lines])
  const add = (product: Product, quantity: number) => setLines(current => {
    const existing = current.find(line => line.product.id === product.id)
    const next = clampQuantity((existing?.quantity ?? 0) + quantity, product.stock_quantity)
    if (!next) return current
    return existing ? current.map(line => line.product.id === product.id ? { product, quantity: next } : line)
      : [...current, { product, quantity: next }]
  })
  const update = (id: string, quantity: number) => setLines(current => current.map(line =>
    line.product.id === id ? { ...line, quantity: clampQuantity(quantity, line.product.stock_quantity) } : line
  ).filter(line => line.quantity > 0))
  const remove = (id: string) => setLines(current => current.filter(line => line.product.id !== id))
  return <CartContext.Provider value={{ lines, add, update, remove,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: lines.reduce((n, l) => n + l.quantity * l.product.price_paise, 0),
  }}>{children}</CartContext.Provider>
}
export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('Cart provider is required')
  return cart
}
