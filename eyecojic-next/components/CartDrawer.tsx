'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useCart } from '@/context/CartContext'
import { SHIPPING, paiseToINR, prepaidShippingCharge } from '@/lib/shipping'

export default function CartDrawer() {
  const { lines, isOpen, closeCart, updateQty, removeLine, checkout, count, subtotalAmount, loading, applyDiscount } = useCart()
  const [discountCode, setDiscountCode] = useState('')
  const [discountApplying, setDiscountApplying] = useState(false)
  const [discountMsg, setDiscountMsg] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeCart()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeCart])

  const subtotalPaise = Math.round(parseFloat(subtotalAmount) * 100)
  const shippingPaise = prepaidShippingCharge(subtotalPaise)
  const shippingLabel = shippingPaise === 0 ? 'Free' : paiseToINR(shippingPaise)
  const remaining = SHIPPING.FREE_THRESHOLD_PAISE - subtotalPaise

  const handleDiscount = async () => {
    if (!discountCode.trim()) return
    setDiscountApplying(true)
    setDiscountMsg('')
    try {
      await applyDiscount(discountCode.trim())
      setDiscountMsg('Discount applied!')
    } catch {
      setDiscountMsg('Invalid or expired code.')
    } finally {
      setDiscountApplying(false)
    }
  }

  return (
    <div className={`fixed inset-0 z-[70] ${isOpen ? '' : 'pointer-events-none'}`} aria-hidden={!isOpen}>
      {/* backdrop */}
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-umber/40 backdrop-blur-sm transition-opacity duration-500 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* panel */}
      <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>

        {/* header */}
        <div className="flex items-center justify-between border-b border-umber/10 px-8 py-6">
          <p className="text-[11px] uppercase tracking-[0.35em] text-umber">
            Your Bag {count > 0 && `· ${count}`}
          </p>
          <button onClick={closeCart} className="font-serif text-2xl leading-none text-umber" aria-label="Close">×</button>
        </div>

        {/* free shipping progress */}
        {lines.length > 0 && remaining > 0 && (
          <div className="bg-bronze/10 px-8 py-3 text-xs text-umber">
            Add <strong>{paiseToINR(remaining)}</strong> more for free shipping
          </div>
        )}
        {lines.length > 0 && remaining <= 0 && (
          <div className="bg-green-50 px-8 py-3 text-xs text-green-700 font-semibold">
            ✓ You&apos;ve got free shipping!
          </div>
        )}

        {/* lines */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-serif text-2xl italic text-umber">Your bag is empty.</p>
              <p className="mt-3 max-w-[16rem] text-xs font-light leading-relaxed text-smoke">Add a product to get started.</p>
            </div>
          ) : (
            <ul className="divide-y divide-umber/10">
              {lines.map(line => {
                const v = line.merchandise
                const imgUrl = v.product.featuredImage?.url ?? '/images/product.png'
                const price = `₹${parseFloat(v.price.amount).toFixed(2)}`
                const lineTotal = `₹${parseFloat(line.cost.totalAmount.amount).toFixed(2)}`
                return (
                  <li key={line.id} className="flex gap-5 py-6">
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-cream">
                      <Image src={imgUrl} alt={v.product.title} fill className="object-cover" />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-serif text-base leading-tight">{v.product.title}</p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-smoke">{v.title}</p>
                          <p className="mt-0.5 text-sm text-umber/60">{price} each</p>
                        </div>
                        <p className="font-serif text-base">{lineTotal}</p>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="flex items-center border border-umber/20">
                          <button
                            onClick={() => updateQty(line.id, line.quantity - 1)}
                            disabled={loading}
                            className="px-3 py-1 text-sm hover:bg-cream disabled:opacity-40"
                          >−</button>
                          <span className="w-8 text-center text-xs">{line.quantity}</span>
                          <button
                            onClick={() => updateQty(line.id, line.quantity + 1)}
                            disabled={loading}
                            className="px-3 py-1 text-sm hover:bg-cream disabled:opacity-40"
                          >+</button>
                        </div>
                        <button
                          onClick={() => removeLine(line.id)}
                          disabled={loading}
                          className="text-[10px] uppercase tracking-[0.25em] text-smoke hover:text-umber hover:underline disabled:opacity-40"
                        >Remove</button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* footer */}
        {lines.length > 0 && (
          <div className="border-t border-umber/10 px-8 py-6 space-y-4">

            {/* discount code */}
            <div className="flex gap-2">
              <input
                type="text"
                value={discountCode}
                onChange={e => setDiscountCode(e.target.value)}
                placeholder="Discount code"
                className="flex-1 border border-umber/20 bg-white px-3 py-2 text-sm outline-none focus:border-bronze"
              />
              <button
                onClick={handleDiscount}
                disabled={discountApplying || !discountCode.trim()}
                className="shrink-0 bg-umber px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-ivory hover:bg-bronze disabled:opacity-40"
              >
                {discountApplying ? '...' : 'Apply'}
              </button>
            </div>
            {discountMsg && (
              <p className={`text-xs ${discountMsg.includes('Invalid') ? 'text-red-500' : 'text-green-600'}`}>
                {discountMsg}
              </p>
            )}

            {/* totals */}
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-umber/70">
                <span>Subtotal</span>
                <span>₹{parseFloat(subtotalAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-umber/70">
                <span>Shipping (prepaid)</span>
                <span className={shippingPaise === 0 ? 'text-green-600 font-semibold' : ''}>{shippingLabel}</span>
              </div>
              <div className="flex justify-between text-umber/70 text-xs">
                <span>COD charge</span>
                <span>{paiseToINR(SHIPPING.COD_CHARGE_PAISE)}</span>
              </div>
              <p className="text-[10px] text-umber/40 leading-snug">
                GST included · Taxes calculated at checkout · COD available up to {paiseToINR(SHIPPING.COD_MAX_ORDER_PAISE)}
              </p>
            </div>

            {/* checkout */}
            <button
              onClick={checkout}
              disabled={loading}
              className="w-full bg-bronze py-4 text-[11px] uppercase tracking-[0.35em] text-ivory transition-colors hover:bg-umber disabled:opacity-50"
            >
              {loading ? 'Please wait…' : 'Proceed to Checkout →'}
            </button>
            <p className="text-center text-[10px] text-umber/40">
              You will be redirected to Shopify&apos;s secure checkout
            </p>
          </div>
        )}
      </aside>
    </div>
  )
}
