'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { gsap } from '@/hooks/useSmoothScroll'
import { useCart } from '@/context/CartContext'
import { useProduct } from '@/hooks/useProduct'
import { formatShopifyPrice, discountPercent } from '@/lib/shopify-queries'
import type { ShopifyVariant } from '@/lib/shopify-queries'
import Reviews from '@/components/Reviews'

const PRODUCT_HANDLE = 'eyecojic-under-eye-gel'

const FAQS = [
  { q: 'Where can I buy Eyecojic?', a: 'Eyecojic is available on Eyecojic.com, Amazon, Flipkart, and Myntra.' },
  { q: 'How do I know if the product I buy on Amazon is authentic?', a: 'Always purchase from the official Eyecojic store listed on Amazon, Flipkart or Myntra. Look for the verified seller badge.' },
  { q: "How did the Eyecojic brand begin?", a: "Eyecojic was created by R'Keon Life Sciences (RLS), a trusted name in ophthalmic care since 1973." },
  { q: 'What is the best treatment for under eye dark circles?', a: 'Consistent use of Eyecojic Under Eye Gel with 2% Kojic Acid and Vitamin E, applied morning and evening.' },
]

const MARKETPLACES = [
  { name: 'Amazon', logo: '/images/amazon.svg' },
  { name: 'Flipkart', logo: '/images/flipkart.png' },
  { name: 'Myntra', logo: '/images/myntra.png' },
]

function SizeSelector({ variants, add }: { variants: ShopifyVariant[]; add: (id: string, qty?: number) => Promise<void> }) {
  const [selected, setSelected] = useState(0)
  const [adding, setAdding] = useState(false)
  const current = variants[selected]

  const handleBuyNow = async () => {
    if (!current || !current.availableForSale) return
    setAdding(true)
    try { await add(current.id) } finally { setAdding(false) }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-bronze">Choose Size</p>
      <div className="flex flex-wrap gap-3">
        {variants.map((v, i) => (
          <button
            key={v.id}
            onClick={() => setSelected(i)}
            disabled={!v.availableForSale}
            className={`rounded-lg border px-5 py-2.5 text-sm font-semibold transition-colors ${
              selected === i
                ? 'border-bronze bg-bronze text-white'
                : 'border-umber/20 text-umber hover:border-bronze hover:text-bronze'
            } ${!v.availableForSale ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            {v.title}
          </button>
        ))}
      </div>
      {current && (
        <div className="flex items-center gap-4 pt-1">
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-2xl font-bold text-umber">{formatShopifyPrice(current.price)}</span>
            {current.compareAtPrice && (
              <span className="text-sm text-umber/40 line-through">{formatShopifyPrice(current.compareAtPrice)}</span>
            )}
            {discountPercent(current.price, current.compareAtPrice) > 0 && (
              <span className="text-xs font-semibold text-bronze">{discountPercent(current.price, current.compareAtPrice)}% off</span>
            )}
          </div>
          <button
            onClick={handleBuyNow}
            disabled={adding || !current.availableForSale}
            className="bg-bronze px-8 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-umber disabled:opacity-50"
          >
            {adding ? 'Adding…' : current.availableForSale ? 'Buy Now' : 'Out of Stock'}
          </button>
        </div>
      )}
    </div>
  )
}

export default function ShopPage() {
  const root = useRef<HTMLElement>(null)
  const { product, loading, error } = useProduct(PRODUCT_HANDLE)
  const { add } = useCart()
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.shop-fade', { autoAlpha: 0, y: 24, duration: 1, ease: 'power3.out', stagger: 0.1, delay: 0.2 })
    }, root)
    return () => ctx.revert()
  }, [])

  const variants = product?.variants?.nodes ?? []
  const featuredImg = product?.featuredImage?.url ?? '/images/product.png'

  return (
    <section ref={root} className="pb-16 pt-28 md:pt-40">
      <div className="mx-auto max-w-6xl px-5 md:px-10">

        <div className="shop-fade mb-10 text-center">
          <h1 className="font-serif text-3xl font-bold leading-tight text-umber md:text-4xl lg:text-5xl">
            <strong>Gentle Care For Brighter Under Eyes.</strong>
          </h1>
          <p className="mt-3 text-base font-light text-umber/60">Choose the perfect package for your under eye care routine.</p>
        </div>

        {/* product block */}
        {loading ? (
          <div className="flex justify-center py-24">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-bronze border-t-transparent" />
          </div>
        ) : error ? (
          <p className="text-center text-sm text-red-500 py-10">{error}</p>
        ) : (
          <div className="shop-fade grid grid-cols-1 gap-10 border-t border-umber/10 pt-10 lg:grid-cols-2 lg:gap-16">
            <div className="flex items-center justify-center rounded-2xl bg-[#fce9ed] p-10 relative min-h-[300px]">
              <Image src={featuredImg} alt={product?.title ?? 'Eyecojic Under Eye Gel'} fill className="object-contain p-6" />
            </div>
            <div className="flex flex-col justify-center">
              <span className="mb-3 inline-block border border-bronze/40 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-bronze">Featured Product</span>
              <h2 className="font-serif text-2xl font-bold leading-snug text-umber md:text-3xl">
                {product?.title ?? 'Eyecojic Under Eye Gel for Reducing Dark Circles With 2% Kojic Acid'}
              </h2>
              {product?.description && (
                <p className="mt-4 text-base font-light leading-relaxed text-umber/70">{product.description}</p>
              )}
              <div className="mt-6 space-y-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-bronze">Product Highlights</p>
                  <p className="text-base font-light leading-relaxed text-umber/70">Specially formulated to reduce dark circles and nourish the delicate skin under your eyes.</p>
                </div>
                <div className="border-t border-umber/10 pt-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-bronze">Ingredients</p>
                  <ul className="space-y-2">
                    <li className="flex items-start gap-3 text-base font-light text-umber/70"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-bronze" /><span><strong className="font-semibold text-umber">2% Kojic Acid</strong> helps lighten dark circles and brighten the under-eye area</span></li>
                    <li className="flex items-start gap-3 text-base font-light text-umber/70"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-bronze" /><span><strong className="font-semibold text-umber">Vitamin E</strong> provides antioxidant protection and nourishes the skin</span></li>
                  </ul>
                </div>
                <div className="border-t border-umber/10 pt-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-bronze">Key Benefits</p>
                  <ul className="space-y-2">
                    {['Reduces appearance of dark circles', 'Brightens and deeply nourishes the under-eye area', 'Lightweight, soothing, and effective formula'].map(b => (
                      <li key={b} className="flex items-start gap-3 text-base font-light text-umber/70"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-bronze" />{b}</li>
                    ))}
                  </ul>
                </div>
                {variants.length > 0 && (
                  <div className="border-t border-umber/10 pt-4">
                    <SizeSelector variants={variants} add={add} />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* marketplace */}
        <div className="shop-fade mt-14 flex flex-col items-center gap-5 rounded-2xl border border-umber/10 p-8 text-center md:flex-row md:justify-between md:text-left">
          <div>
            <p className="text-lg font-semibold text-umber">Also Available On</p>
            <p className="mt-1 text-base font-light text-umber/60">Get Eyecojic easily from your preferred online shopping platform.</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            {MARKETPLACES.map(m => (
              <a key={m.name} href="#" className="flex items-center justify-center rounded-lg border border-umber/15 px-5 py-3 hover:border-bronze hover:shadow-sm">
                <Image src={m.logo} alt={m.name} width={80} height={24} className="h-6 w-auto object-contain" />
              </a>
            ))}
          </div>
        </div>

        <Reviews />

        {/* FAQs */}
        <div className="shop-fade mt-14 border-t border-umber/10 pt-10">
          <h2 className="mb-8 font-serif text-3xl font-bold text-umber md:text-4xl lg:text-5xl"><strong>Frequently Asked Questions.</strong></h2>
          <div className="divide-y divide-umber/10 border-y border-umber/10">
            {FAQS.map((f, i) => (
              <div key={i}>
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left">
                  <span className="text-base font-medium text-umber">{f.q}</span>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-bronze/50 text-bronze transition-all duration-300 ${openFaq === i ? 'rotate-180 bg-bronze text-white' : ''}`}>
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </span>
                </button>
                {openFaq === i && <p className="pb-5 text-base font-light leading-relaxed text-umber/70">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  )
}
