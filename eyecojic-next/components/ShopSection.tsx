'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { gsap } from '@/hooks/useSmoothScroll'
import { useCart } from '@/context/CartContext'
import { useProduct } from '@/hooks/useProduct'
import { formatShopifyPrice, discountPercent } from '@/lib/shopify-queries'
import type { ShopifyVariant } from '@/lib/shopify-queries'

const PRODUCT_HANDLE = 'eyecojic-under-eye-gel'

function VariantCard({
  variant,
  selected,
  onClick,
}: {
  variant: ShopifyVariant
  selected: boolean
  onClick: () => void
}) {
  const saving = discountPercent(variant.price, variant.compareAtPrice)

  return (
    <button
      onClick={onClick}
      className={`relative flex flex-col rounded-2xl border-2 overflow-hidden transition-all ${
        selected ? 'border-bronze shadow-md' : 'border-umber/10 hover:border-bronze/50'
      } ${!variant.availableForSale ? 'opacity-50 cursor-not-allowed' : ''}`}
      disabled={!variant.availableForSale}
    >
      {/* Most popular badge on 2nd variant */}
      {saving > 0 && (
        <span className="absolute top-3 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded-full border border-bronze/40 bg-white px-3 py-1 text-xs font-semibold text-umber shadow-sm">
          Most Popular
        </span>
      )}

      <div className="flex items-center justify-center bg-[#fdf6f0] px-6 pt-10 pb-4 h-48 relative">
        {variant.image?.url ? (
          <Image src={variant.image.url} alt={variant.title} fill className="object-contain p-4" />
        ) : (
          <Image src="/images/product.png" alt={variant.title} fill className="object-contain p-4" />
        )}
      </div>

      <div className="p-4 text-center flex flex-col gap-1">
        <p className="font-serif text-sm font-bold text-umber">{variant.title}</p>
        <div className="flex items-baseline justify-center gap-2">
          <span className="font-serif text-xl font-bold text-umber">{formatShopifyPrice(variant.price)}</span>
          {variant.compareAtPrice && (
            <span className="text-sm text-umber/40 line-through">{formatShopifyPrice(variant.compareAtPrice)}</span>
          )}
        </div>
        {saving > 0 && (
          <span className="text-xs font-semibold text-bronze">{saving}% off</span>
        )}
        {!variant.availableForSale && (
          <span className="text-xs text-red-500">Out of stock</span>
        )}
      </div>
    </button>
  )
}

export default function ShopSection() {
  const root = useRef<HTMLElement>(null)
  const { product, loading, error } = useProduct(PRODUCT_HANDLE)
  const { add, loading: cartLoading } = useCart()
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.shop-card', {
        autoAlpha: 0,
        y: 30,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.12,
        scrollTrigger: { trigger: root.current, start: 'top 78%' },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  const variants = product?.variants?.nodes ?? []
  const selected = variants[selectedIdx]

  const handleAddToCart = async () => {
    if (!selected || !selected.availableForSale) return
    setAdding(true)
    try {
      await add(selected.id, qty)
    } finally {
      setAdding(false)
    }
  }

  return (
    <section ref={root} className="w-full bg-[#fdf6f0] py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-5 md:px-10">

        <div className="mb-3 text-center">
          <h2 className="font-serif text-3xl font-bold text-umber md:text-4xl lg:text-5xl">
            Shop Eyecojic Gel
          </h2>
          <p className="mt-3 text-base font-light text-umber/60">
            Choose the perfect package for your eye care routine.
          </p>
        </div>

        {loading && (
          <div className="mt-10 flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-bronze border-t-transparent" />
          </div>
        )}

        {error && (
          <p className="mt-10 text-center text-sm text-red-500">{error}</p>
        )}

        {!loading && !error && variants.length > 0 && (
          <>
            {/* variant cards grid */}
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {variants.map((v, i) => (
                <div key={v.id} className="shop-card">
                  <VariantCard
                    variant={v}
                    selected={i === selectedIdx}
                    onClick={() => { setSelectedIdx(i); setQty(1) }}
                  />
                </div>
              ))}
            </div>

            {/* add to cart row */}
            {selected && (
              <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                {/* qty stepper */}
                <div className="flex items-center rounded-lg border border-umber/20 overflow-hidden">
                  <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-4 py-3 text-sm text-umber hover:bg-white">−</button>
                  <span className="w-10 text-center text-sm font-semibold text-umber">{qty}</span>
                  <button onClick={() => setQty(q => q + 1)} className="px-4 py-3 text-sm text-umber hover:bg-white">+</button>
                </div>

                <button
                  onClick={handleAddToCart}
                  disabled={adding || cartLoading || !selected.availableForSale}
                  className="flex items-center gap-2 rounded-lg bg-bronze px-10 py-3.5 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-umber disabled:opacity-50"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
                  </svg>
                  {adding ? 'Adding…' : selected.availableForSale ? 'Add to Cart' : 'Out of Stock'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
