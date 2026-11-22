import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from '../hooks/useSmoothScroll'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../data/products'

const SHOP_PRODUCTS = [
  {
    slug: 'Eyecojic-under-eye-gel',
    name: 'Eyecojic Under Eye Gel',
    size: '15 G',
    tagline: 'Perfect for first time users',
    price: 349,
    originalPrice: 499,
    img: '/images/pack of one.jpeg',
    badge: null,
  },
  {
    slug: 'Eyecojic-daily-care',
    name: 'Eyecojic Under Eye Gel',
    size: '30 G',
    tagline: 'Best value for regular use',
    price: 599,
    originalPrice: 849,
    img: '/images/pack of 2.jpeg',
    badge: 'Most Popular',
  },
  {
    slug: 'Eyecojic-care-set',
    name: 'Eyecojic Under Eye Gel',
    size: '45 G',
    tagline: 'Maximum savings, family pack',
    price: 849,
    originalPrice: 1199,
    img: '/images/pack of 3.jpeg',
    badge: null,
  },
]

function ProductCard({ product }: { product: typeof SHOP_PRODUCTS[0] }) {
  const [qty, setQty] = useState(1)
  const { add } = useCart()

  return (
    <div className="relative flex flex-col rounded-2xl border border-umber/10 bg-white shadow-sm overflow-hidden">
      {/* Most Popular badge */}
      {product.badge && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
          <span className="whitespace-nowrap rounded-full border border-bronze/40 bg-white px-4 py-1.5 text-sm font-semibold text-umber shadow-sm">
            {product.badge}
          </span>
        </div>
      )}

      {/* image */}
      <div className="flex items-center justify-center bg-[#fdf6f0] px-8 pt-10 pb-6 h-56 md:h-64">
        <img
          src={product.img}
          alt={product.name}
          className="h-full w-auto object-contain"
        />
      </div>

      {/* info */}
      <div className="flex flex-col flex-1 p-6 text-center">
        <h3 className="font-serif text-lg font-bold text-umber leading-snug">{product.name}</h3>
        <p className="mt-1 text-sm font-semibold text-bronze">{product.size}</p>
        <p className="mt-1 text-sm font-light text-umber/50">{product.tagline}</p>

        {/* price */}
        <div className="mt-4 flex items-baseline justify-center gap-3">
          <span className="font-serif text-2xl font-bold text-umber">{formatPrice(product.price)}</span>
          <span className="text-sm text-umber/40 line-through">{formatPrice(product.originalPrice)}</span>
        </div>

        {/* add to cart + stepper */}
        <div className="mt-5 flex items-center gap-2">
          <button
            onClick={() => add(product.slug, qty)}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-bronze py-3 text-sm font-semibold text-white transition-colors hover:bg-umber"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
            Add to Cart
          </button>

          {/* qty stepper */}
          <div className="flex items-center rounded-lg border border-umber/20 overflow-hidden">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="px-3 py-3 text-sm text-umber transition-colors hover:bg-gray-50"
              aria-label="Decrease"
            >−</button>
            <span className="w-8 text-center text-sm font-semibold text-umber">{qty}</span>
            <button
              onClick={() => setQty((q) => q + 1)}
              className="px-3 py-3 text-sm text-umber transition-colors hover:bg-gray-50"
              aria-label="Increase"
            >+</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ShopSection() {
  const root = useRef<HTMLElement>(null)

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

  return (
    <section ref={root} className="w-full bg-[#fdf6f0] py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-5 md:px-10">

        {/* heading */}
        <div className="mb-3 text-center">
          <h2 className="font-serif text-3xl font-bold text-umber md:text-4xl lg:text-5xl">
            Shop Eyecojic Gel
          </h2>
          <p className="mt-3 text-base font-light text-umber/60">
            Choose the perfect package for your eye care routine.
          </p>
        </div>

        {/* cards grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SHOP_PRODUCTS.map((p) => (
            <div key={p.slug} className="shop-card">
              <ProductCard product={p} />
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
