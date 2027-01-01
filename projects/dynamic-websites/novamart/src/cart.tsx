import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { clampQuantity, database, type Product, type ProductVariant } from './data'
import { addCartLine, cartTotals, lineKey, lineMaxStock, type CartLine } from './commerce'
import { useAuth } from './auth'
import { customerCart } from './repositories'

type Line = CartLine

type CartState = {
  lines: Line[]
  count: number
  subtotal: number
  loading: boolean
  syncing: boolean
  add: (product: Product, quantity: number, variant?: ProductVariant | null) => boolean
  update: (productId: string, quantity: number, variantId?: string | null) => void
  remove: (productId: string, variantId?: string | null) => void
  clear: () => Promise<void>
  refreshFromServer: () => Promise<void>
  notify: (message: string) => void
}

const CartContext = createContext<CartState | null>(null)
const storageKey = 'novamart-guest-cart-v1'

function readGuestCart(): Line[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (!Array.isArray(value)) return []
    return value.filter(
      (line): line is Line =>
        Boolean(
          line &&
            typeof line.product?.id === 'string' &&
            typeof line.product.name === 'string' &&
            Number.isInteger(line.product.price_paise) &&
            Number.isInteger(line.product.stock_quantity) &&
            Number.isInteger(line.quantity) &&
            line.quantity > 0 &&
            line.quantity <= 99,
        ),
    )
  } catch {
    return []
  }
}

function writeGuestCart(lines: Line[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(lines))
  } catch {
    /* Storage may be unavailable. */
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, workspaceIds } = useAuth()
  const [lines, setLines] = useState<Line[]>(readGuestCart)
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState('')
  const mergedForUserRef = useRef<string | null>(null)

  const notify = useCallback((message: string) => {
    setNotice(message)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Persist guest cart only when signed out
  useEffect(() => {
    if (!user) {
      writeGuestCart(lines)
    }
  }, [lines, user])

  const loadServerCart = useCallback(async (userId: string) => {
    const rows = await customerCart.list(userId)
    const validLines: Line[] = []
    let adjusted = false

    for (const row of rows) {
      if (!row.product || !row.product.is_active) {
        adjusted = true
        await customerCart.remove(userId, row.product_id, row.variant_id).catch(() => {})
        continue
      }
      if (row.variant_id && (!row.variant || !row.variant.is_active)) {
        adjusted = true
        await customerCart.remove(userId, row.product_id, row.variant_id).catch(() => {})
        continue
      }
      const stock = row.variant ? row.variant.stock_quantity : row.product.stock_quantity
      if (stock <= 0) {
        adjusted = true
        await customerCart.remove(userId, row.product_id, row.variant_id).catch(() => {})
        continue
      }
      const clamped = clampQuantity(row.quantity, stock)
      if (clamped !== row.quantity) {
        adjusted = true
        await customerCart.setQuantity(userId, row.cart_id, row.product_id, clamped, row.variant_id).catch(() => {})
      }
      if (clamped > 0) {
        validLines.push({
          product: row.product,
          variant: row.variant ?? null,
          quantity: clamped,
        })
      }
    }

    setLines(validLines)
    if (adjusted) {
      setNotice('Some cart items were adjusted to match current availability.')
    }
  }, [])

  // Merge guest cart into authenticated user cart once on login
  useEffect(() => {
    if (!user || !database || !workspaceIds) {
      if (!user) {
        mergedForUserRef.current = null
        setLines(readGuestCart())
      }
      return
    }

    let cancelled = false
    const syncOnLogin = async () => {
      setLoading(true)
      try {
        if (mergedForUserRef.current !== user.id) {
          const guestLines = readGuestCart()
          if (guestLines.length > 0) {
            const existingRows = await customerCart.list(user.id)
            const existingQtyMap = new Map<string, number>()
            for (const row of existingRows) {
              existingQtyMap.set(lineKey(row.product_id, row.variant_id), row.quantity)
            }

            // Look up authoritative products & variants before merging
            const productIds = [...new Set(guestLines.map(l => l.product.id))]
            const { data: liveProducts } = await database!
              .from('products')
              .select('*, product_variants(*)')
              .in('id', productIds)
              .eq('is_active', true)

            const liveMap = new Map((liveProducts ?? []).map(p => [p.id, p as Product]))

            for (const guestLine of guestLines) {
              const liveProduct = liveMap.get(guestLine.product.id)
              if (!liveProduct) continue
              const liveVariant = guestLine.variant?.id
                ? (liveProduct.product_variants ?? []).find(v => v.id === guestLine.variant?.id && v.is_active) ?? null
                : null
              if (guestLine.variant?.id && !liveVariant) continue
              const stock = liveVariant ? liveVariant.stock_quantity : liveProduct.stock_quantity
              if (stock <= 0) continue

              const key = lineKey(liveProduct.id, liveVariant?.id)
              const combined = clampQuantity((existingQtyMap.get(key) ?? 0) + guestLine.quantity, Math.min(stock, 99))
              if (combined > 0) {
                await customerCart.setQuantity(user.id, workspaceIds.cartId, liveProduct.id, combined, liveVariant?.id ?? null)
              }
            }
            writeGuestCart([])
          }
          mergedForUserRef.current = user.id
        }

        if (!cancelled) {
          await loadServerCart(user.id)
        }
      } catch {
        if (!cancelled) setNotice('Could not sync your saved cart. Please refresh.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void syncOnLogin()
    return () => {
      cancelled = true
    }
  }, [user, workspaceIds, loadServerCart])

  const refreshFromServer = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      await loadServerCart(user.id)
    } finally {
      setLoading(false)
    }
  }, [user, loadServerCart])

  const add = (product: Product, quantity: number, variant: ProductVariant | null = null) => {
    const stock = variant ? variant.stock_quantity : product.stock_quantity
    const targetKey = lineKey(product.id, variant?.id)
    const existing = lines.find(line => lineKey(line.product.id, line.variant?.id) === targetKey)?.quantity ?? 0

    if (!Number.isSafeInteger(quantity) || quantity <= 0 || existing >= stock) {
      setNotice('Available stock limit reached.')
      return false
    }

    const nextLines = addCartLine(lines, product, quantity, variant)
    setLines(nextLines)
    setNotice('Added to your cart.')

    if (user && workspaceIds) {
      const targetLine = nextLines.find(l => lineKey(l.product.id, l.variant?.id) === targetKey)
      if (targetLine) {
        setSyncing(true)
        customerCart
          .setQuantity(user.id, workspaceIds.cartId, product.id, targetLine.quantity, variant?.id ?? null)
          .catch(() => {
            setNotice('Could not save cart update to server.')
            void loadServerCart(user.id)
          })
          .finally(() => setSyncing(false))
      }
    }
    return true
  }

  const update = (productId: string, quantity: number, variantId: string | null = null) => {
    const targetKey = lineKey(productId, variantId)
    const existingLine = lines.find(l => lineKey(l.product.id, l.variant?.id) === targetKey)
    if (!existingLine) return

    const clamped = clampQuantity(quantity, Math.min(lineMaxStock(existingLine), 99))
    setLines(current =>
      current
        .map(line => (lineKey(line.product.id, line.variant?.id) === targetKey ? { ...line, quantity: clamped } : line))
        .filter(line => line.quantity > 0),
    )

    if (user && workspaceIds) {
      setSyncing(true)
      const op =
        clamped > 0
          ? customerCart.setQuantity(user.id, workspaceIds.cartId, productId, clamped, variantId)
          : customerCart.remove(user.id, productId, variantId)
      op.catch(() => {
        setNotice('Could not sync quantity change.')
        void loadServerCart(user.id)
      }).finally(() => setSyncing(false))
    }
  }

  const remove = (productId: string, variantId: string | null = null) => {
    const targetKey = lineKey(productId, variantId)
    setLines(current => current.filter(line => lineKey(line.product.id, line.variant?.id) !== targetKey))
    if (user) {
      setSyncing(true)
      customerCart
        .remove(user.id, productId, variantId)
        .catch(() => {
          setNotice('Could not remove item from saved cart.')
          void loadServerCart(user.id)
        })
        .finally(() => setSyncing(false))
    }
  }

  const clear = async () => {
    setLines([])
    if (!user) {
      writeGuestCart([])
      return
    }
    await customerCart.clear(user.id)
  }

  return (
    <CartContext.Provider
      value={{
        lines,
        loading,
        syncing,
        add,
        update,
        remove,
        clear,
        refreshFromServer,
        notify,
        ...cartTotals(lines),
      }}
    >
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {notice && <div className="toast">{notice}</div>}
      </div>
    </CartContext.Provider>
  )
}

export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('Cart provider is required')
  return cart
}
