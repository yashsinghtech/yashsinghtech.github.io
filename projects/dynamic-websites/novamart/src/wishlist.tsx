import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { useCart } from './cart'
import { wishlist as wishlistRepo, type WishlistItemRow } from './repositories'

type WishlistState = {
  items: WishlistItemRow[]
  loading: boolean
  hasProduct: (productId: string) => boolean
  toggle: (productId: string) => Promise<boolean>
  remove: (productId: string) => Promise<void>
  refresh: () => Promise<void>
}

const WishlistContext = createContext<WishlistState | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, workspaceIds } = useAuth()
  const { notify } = useCart()
  const [items, setItems] = useState<WishlistItemRow[]>([])
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([])
      return
    }
    setLoading(true)
    try {
      const data = await wishlistRepo.list(user.id)
      setItems(data)
    } catch {
      notify('Could not load your wishlist.')
    } finally {
      setLoading(false)
    }
  }, [user, notify])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const hasProduct = (productId: string) => items.some(item => item.product_id === productId)

  const toggle = async (productId: string) => {
    if (!user || !workspaceIds) {
      notify('Sign in to save items to your wishlist.')
      return false
    }
    const exists = hasProduct(productId)
    if (exists) {
      setItems(prev => prev.filter(item => item.product_id !== productId))
      try {
        await wishlistRepo.remove(user.id, productId)
        notify('Removed from wishlist.')
        return false
      } catch {
        await refresh()
        notify('Could not update wishlist.')
        return true
      }
    } else {
      try {
        await wishlistRepo.add(user.id, workspaceIds.wishlistId, productId)
        await refresh()
        notify('Saved to your wishlist.')
        return true
      } catch {
        notify('Could not add item to wishlist.')
        return false
      }
    }
  }

  const remove = async (productId: string) => {
    if (!user) return
    setItems(prev => prev.filter(item => item.product_id !== productId))
    try {
      await wishlistRepo.remove(user.id, productId)
      notify('Removed from wishlist.')
    } catch {
      await refresh()
      notify('Could not remove item from wishlist.')
    }
  }

  return (
    <WishlistContext.Provider value={{ items, loading, hasProduct, toggle, remove, refresh }}>
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('WishlistProvider is required.')
  return ctx
}
