'use client'

import { useEffect, useState } from 'react'
import { getProductByHandle, type ShopifyProduct } from '@/lib/shopify-queries'

export function useProduct(handle: string) {
  const [product, setProduct] = useState<ShopifyProduct | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getProductByHandle(handle)
      .then(p => {
        setProduct(p)
        if (!p) setError('Product not found')
      })
      .catch(e => setError(e?.message ?? 'Failed to load product'))
      .finally(() => setLoading(false))
  }, [handle])

  return { product, loading, error }
}
