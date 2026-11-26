'use client'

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
  cartGet,
  cartLinesAdd,
  cartLinesUpdate,
  cartLinesRemove,
  cartDiscountCodesUpdate,
  type ShopifyCart,
  type CartLine,
} from '@/lib/shopify-cart'

const CART_ID_KEY = 'eyecojic-shopify-cart-id'

type CartContextValue = {
  cart: ShopifyCart | null
  loading: boolean
  count: number
  subtotalAmount: string
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  add: (variantId: string, quantity?: number) => Promise<void>
  updateQty: (lineId: string, quantity: number) => Promise<void>
  removeLine: (lineId: string) => Promise<void>
  applyDiscount: (code: string) => Promise<void>
  checkout: () => void
  lines: CartLine[]
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<ShopifyCart | null>(null)
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  // On mount: restore existing cart from localStorage
  useEffect(() => {
    const savedId = localStorage.getItem(CART_ID_KEY)
    if (!savedId) return
    cartGet(savedId)
      .then(c => {
        if (c) {
          setCart(c)
        } else {
          // Cart expired on Shopify side — clear it
          localStorage.removeItem(CART_ID_KEY)
        }
      })
      .catch(() => localStorage.removeItem(CART_ID_KEY))
  }, [])

  const saveCart = (c: ShopifyCart) => {
    setCart(c)
    localStorage.setItem(CART_ID_KEY, c.id)
  }

  const add = useCallback(async (variantId: string, quantity = 1) => {
    setLoading(true)
    try {
      let updated: ShopifyCart
      const cartId = localStorage.getItem(CART_ID_KEY)

      if (cartId) {
        // Try adding to existing cart
        try {
          updated = await cartLinesAdd(cartId, [{ merchandiseId: variantId, quantity }])
        } catch {
          // Cart may have expired — create a new one
          localStorage.removeItem(CART_ID_KEY)
          updated = await cartCreate([{ merchandiseId: variantId, quantity }])
        }
      } else {
        updated = await cartCreate([{ merchandiseId: variantId, quantity }])
      }

      saveCart(updated)
      setIsOpen(true)
    } finally {
      setLoading(false)
    }
  }, [])

  const updateQty = useCallback(async (lineId: string, quantity: number) => {
    const cartId = localStorage.getItem(CART_ID_KEY)
    if (!cartId) return
    setLoading(true)
    try {
      if (quantity <= 0) {
        const updated = await cartLinesRemove(cartId, [lineId])
        saveCart(updated)
      } else {
        const updated = await cartLinesUpdate(cartId, [{ id: lineId, quantity }])
        saveCart(updated)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  const removeLine = useCallback(async (lineId: string) => {
    const cartId = localStorage.getItem(CART_ID_KEY)
    if (!cartId) return
    setLoading(true)
    try {
      const updated = await cartLinesRemove(cartId, [lineId])
      saveCart(updated)
    } finally {
      setLoading(false)
    }
  }, [])

  const applyDiscount = useCallback(async (code: string) => {
    const cartId = localStorage.getItem(CART_ID_KEY)
    if (!cartId) return
    setLoading(true)
    try {
      const updated = await cartDiscountCodesUpdate(cartId, [code])
      saveCart(updated)
    } finally {
      setLoading(false)
    }
  }, [])

  const checkout = useCallback(() => {
    if (cart?.checkoutUrl) {
      window.location.href = cart.checkoutUrl
    }
  }, [cart])

  const lines = cart?.lines?.nodes ?? []
  const count = cart?.totalQuantity ?? 0
  const subtotalAmount = cart?.cost?.subtotalAmount?.amount ?? '0.00'

  return (
    <CartContext.Provider value={{
      cart,
      loading,
      count,
      subtotalAmount,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      add,
      updateQty,
      removeLine,
      applyDiscount,
      checkout,
      lines,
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
