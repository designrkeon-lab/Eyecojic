import { useLayoutEffect, useRef, useState, useEffect } from 'react'
import { gsap } from '../hooks/useSmoothScroll'
import { useCart } from '../context/CartContext'
import { getProductByHandle } from '../lib/shopify'

const HANDLE = 'eyecojic-under-eye-gel'

type Variant = {
  id: string
  title: string
  availableForSale: boolean
  price: { amount: string }
  compareAtPrice: { amount: string } | null
}

// Fallback images per pack
const PACK_IMAGES: Record<number, string> = {
  0: '/images/pack of one.jpeg',
  1: '/images/pack of 2.jpeg',
  2: '/images/pack of 3.jpeg',
}

export default function ShopSection() {
  const root = useRef<HTMLElement>(null)
  const [variants, setVariants] = useState<Variant[]>([])
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)
  const { add, loading: cartLoading } = useCart()

  useEffect(() => {
    getProductByHandle(HANDLE).then(p => {
      if (p?.variants?.nodes) setVariants(p.variants.nodes as Variant[])
    }).catch(console.error)
  }, [])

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

  const selected = variants[selectedIdx]

  const handleAdd = async () => {
    if (!selected || !selected.availableForSale) return
    setAdding(true)
    try { await add(selected.id, qty) }
    finally { setAdding(false) }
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

        {/* Loading skeleton */}
        {variants.length === 0 && (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0,1,2].map(i => (
              <div key={i} className="animate-pulse rounded-2xl border border-umber/10 bg-white h-72" />
            ))}
          </div>
        )}

        {/* Product cards */}
        {variants.length > 0 && (
          <>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {variants.map((v, i) => {
                const price = parseFloat(v.price.amount)
                const compare = v.compareAtPrice ? parseFloat(v.compareAtPrice.amount) : null
                const saving = compare && compare > price ? Math.round(((compare - price) / compare) * 100) : 0
                const isSelected = i === selectedIdx

                return (
                  <div
                    key={v.id}
                    className="shop-card"
                    onClick={() => { setSelectedIdx(i); setQty(1) }}
                  >
                    <div className={`relative flex flex-col rounded-2xl border-2 overflow-hidden cursor-pointer transition-all ${isSelected ? 'border-bronze shadow-md' : 'border-umber/10 hover:border-bronze/50'} ${!v.availableForSale ? 'opacity-50' : ''}`}>
                      {/* Most popular on middle pack */}
                      {i === 1 && (
                        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10">
                          <span className="whitespace-nowrap rounded-full border border-bronze/40 bg-white px-3 py-1 text-xs font-semibold text-umber shadow-sm">Most Popular</span>
                        </div>
                      )}
                      <div className="flex items-center justify-center bg-[#fdf6f0] h-48 p-4">
                        <img
                          src={PACK_IMAGES[i] ?? '/images/product.png'}
                          alt={v.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-auto object-contain"
                        />
                      </div>
                      <div className="p-4 text-center">
                        <p className="font-serif text-sm font-bold text-umber">{v.title}</p>
                        <div className="mt-1 flex items-baseline justify-center gap-2">
                          <span className="font-serif text-xl font-bold text-umber">₹{price.toFixed(2)}</span>
                          {compare && <span className="text-sm text-umber/40 line-through">₹{compare.toFixed(2)}</span>}
                        </div>
                        {saving > 0 && <p className="mt-0.5 text-xs font-semibold text-bronze">{saving}% off</p>}
                        {!v.availableForSale && <p className="mt-1 text-xs text-red-500">Out of stock</p>}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* qty + add to cart */}
            {selected && (
              <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                <div className="flex items-center rounded-lg border border-umber/20 overflow-hidden">
                  <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-4 py-3 text-sm text-umber hover:bg-white">−</button>
                  <span className="w-10 text-center text-sm font-semibold text-umber">{qty}</span>
                  <button onClick={() => setQty(q => q + 1)} className="px-4 py-3 text-sm text-umber hover:bg-white">+</button>
                </div>
                <button
                  onClick={handleAdd}
                  disabled={adding || cartLoading || !selected.availableForSale}
                  className="flex items-center gap-2 rounded-lg bg-bronze px-10 py-3.5 text-sm font-semibold uppercase tracking-widest text-white hover:bg-umber disabled:opacity-50"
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
