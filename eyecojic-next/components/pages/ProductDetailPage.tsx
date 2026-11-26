'use client'
import { useParams } from 'next/navigation'
import { redirect } from 'next/navigation'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { PRODUCTS, formatPrice } from '@/lib/products'
import { useCart } from '@/context/CartContext'

export default function ProductDetailPage() {
  const params = useParams()
  const slug = params?.slug as string
  const product = PRODUCTS.find(p => p.slug === slug)
  const [qty, setQty] = useState(1)
  const { add } = useCart()

  if (!product) redirect('/products')

  return (
    <section className="pb-32 pt-32 md:pt-40">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <Link href="/products" className="mb-10 inline-flex items-center gap-3 text-sm font-semibold uppercase tracking-widest text-umber/60 hover:text-bronze">
          ← Back to Products
        </Link>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="relative overflow-hidden rounded-t-[8rem] bg-[#fce9ed]">
            <Image src={product.img} alt={product.name} width={600} height={700} className="aspect-[4/5] w-full object-contain scale-110" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-bronze">{product.category}</p>
            <h1 className="mt-4 font-serif text-4xl font-light leading-tight md:text-6xl">{product.name}</h1>
            <p className="mt-3 font-serif text-lg italic text-smoke">{product.latin}</p>
            <p className="mt-8 text-sm font-light leading-relaxed text-umber">{product.description}</p>
            <div className="mt-10 flex items-end justify-between border-t border-umber/10 pt-6">
              <p className="font-serif text-4xl">{formatPrice(product.price)}</p>
              <p className="text-sm font-semibold uppercase tracking-widest text-umber/50">{product.size}</p>
            </div>
            <div className="mt-8 flex gap-3">
              <div className="flex items-center border border-umber/25">
                <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-4 py-3 hover:bg-gray-50">−</button>
                <span className="w-10 text-center text-sm">{qty}</span>
                <button onClick={() => setQty(q => q + 1)} className="px-4 py-3 hover:bg-gray-50">+</button>
              </div>
              <button onClick={() => add(product.slug, qty)} className="flex-1 bg-bronze py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-umber">Buy Now</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
