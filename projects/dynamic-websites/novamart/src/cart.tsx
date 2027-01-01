import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { clampQuantity, type Product } from './data'
import { addCartLine, cartTotals, type CartLine } from './commerce'

type Line = CartLine
type CartState = {
  lines: Line[]; count: number; subtotal: number
  add: (product: Product, quantity: number) => boolean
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
  const [notice, setNotice] = useState('')
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(lines)) } catch { /* Storage may be unavailable. */ } }, [lines])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])
  const add = (product: Product, quantity: number) => {
    const existing = lines.find(line => line.product.id === product.id)?.quantity ?? 0
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || existing >= product.stock_quantity) {
      setNotice('Available stock limit reached.')
      return false
    }
    setLines(current => addCartLine(current, product, quantity))
    setNotice('Added to your cart.')
    return true
  }
  const update = (id: string, quantity: number) => setLines(current => current.map(line =>
    line.product.id === id ? { ...line, quantity: clampQuantity(quantity, line.product.stock_quantity) } : line
  ).filter(line => line.quantity > 0))
  const remove = (id: string) => setLines(current => current.filter(line => line.product.id !== id))
  return <CartContext.Provider value={{ lines, add, update, remove, ...cartTotals(lines) }}>
    {children}<div className="toast-region" role="status" aria-live="polite">{notice && <div className="toast">{notice}</div>}</div>
  </CartContext.Provider>
}
export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('Cart provider is required')
  return cart
}
