import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  cartCreate,
  cartLinesAdd,
  cartLinesUpdate,
  cartLinesRemove,
  cartGet,
  type ShopifyCart,
  type ShopifyCartLine,
} from '../lib/shopify'

const CART_ID_KEY = 'eyecojic-cart-id'

type CartContextValue = {
  cart: ShopifyCart | null
  lines: ShopifyCartLine[]
  count: number
  subtotal: number
  isOpen: boolean
  loading: boolean
  openCart: () => void
  closeCart: () => void
  add: (variantId: string, qty?: number) => Promise<void>
  updateQty: (lineId: string, qty: number) => Promise<void>
  removeLine: (lineId: string) => Promise<void>
  checkout: () => void
  // kept for backward compat with old components that call add(slug)
  setQty: (lineId: string, qty: number) => Promise<void>
  remove: (lineId: string) => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<ShopifyCart | null>(null)
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const id = localStorage.getItem(CART_ID_KEY)
    if (!id) return
    cartGet(id).then(c => {
      if (c) { setCart(c) }
      else { localStorage.removeItem(CART_ID_KEY) }
    }).catch(() => localStorage.removeItem(CART_ID_KEY))
  }, [])

  const save = (c: ShopifyCart) => {
    setCart(c)
    localStorage.setItem(CART_ID_KEY, c.id)
  }

  const add = useCallback(async (variantId: string, qty = 1) => {
    setLoading(true)
    try {
      const id = localStorage.getItem(CART_ID_KEY)
      let updated: ShopifyCart
      if (id) {
        try { updated = await cartLinesAdd(id, [{ merchandiseId: variantId, quantity: qty }]) }
        catch { localStorage.removeItem(CART_ID_KEY); updated = await cartCreate([{ merchandiseId: variantId, quantity: qty }]) }
      } else {
        updated = await cartCreate([{ merchandiseId: variantId, quantity: qty }])
      }
      save(updated)
      setIsOpen(true)
    } catch (e) { console.error('Cart add error:', e) }
    finally { setLoading(false) }
  }, [])

  const updateQty = useCallback(async (lineId: string, qty: number) => {
    const id = localStorage.getItem(CART_ID_KEY)
    if (!id) return
    setLoading(true)
    try {
      const updated = qty <= 0
        ? await cartLinesRemove(id, [lineId])
        : await cartLinesUpdate(id, [{ id: lineId, quantity: qty }])
      save(updated)
    } finally { setLoading(false) }
  }, [])

  const removeLine = useCallback(async (lineId: string) => {
    const id = localStorage.getItem(CART_ID_KEY)
    if (!id) return
    setLoading(true)
    try { save(await cartLinesRemove(id, [lineId])) }
    finally { setLoading(false) }
  }, [])

  const checkout = useCallback(() => {
    if (cart?.checkoutUrl) window.location.href = cart.checkoutUrl
  }, [cart])

  const lines = cart?.lines?.nodes ?? []
  const count = cart?.totalQuantity ?? 0
  const subtotal = parseFloat(cart?.cost?.subtotalAmount?.amount ?? '0')

  return (
    <CartContext.Provider value={{
      cart, lines, count, subtotal, isOpen, loading,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      add, updateQty, removeLine, checkout,
      setQty: updateQty,
      remove: removeLine,
    }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
