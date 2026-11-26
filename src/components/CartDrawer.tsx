import { useEffect } from 'react'
import { useCart } from '../context/CartContext'

export default function CartDrawer() {
  const { lines, isOpen, closeCart, updateQty, removeLine, checkout, count, subtotal, loading } = useCart()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeCart()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeCart])

  const freeShippingThreshold = 499
  const remaining = freeShippingThreshold - subtotal

  return (
    <div className={`fixed inset-0 z-[70] ${isOpen ? '' : 'pointer-events-none'}`} aria-hidden={!isOpen}>
      <div onClick={closeCart} className={`absolute inset-0 bg-umber/40 backdrop-blur-sm transition-opacity duration-500 ${isOpen ? 'opacity-100' : 'opacity-0'}`} />

      <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>

        <div className="flex items-center justify-between border-b border-umber/10 px-8 py-6">
          <p className="text-[11px] uppercase tracking-[0.35em] text-umber">
            Your Bag {count > 0 && `· ${count}`}
          </p>
          <button onClick={closeCart} className="font-serif text-2xl leading-none text-umber" aria-label="Close">×</button>
        </div>

        {/* free shipping banner */}
        {lines.length > 0 && remaining > 0 && (
          <div className="bg-bronze/10 px-8 py-3 text-xs text-umber">
            Add <strong>₹{remaining.toFixed(0)}</strong> more for free shipping
          </div>
        )}
        {lines.length > 0 && remaining <= 0 && (
          <div className="bg-green-50 px-8 py-3 text-xs font-semibold text-green-700">
            ✓ You've got free shipping!
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-8 py-6">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-serif text-2xl italic text-umber">Your bag is empty.</p>
              <p className="mt-3 max-w-[16rem] text-xs font-light leading-relaxed text-smoke">Add a product to get started.</p>
            </div>
          ) : (
            <ul className="divide-y divide-umber/10">
              {lines.map((l) => {
                const price = `₹${parseFloat(l.merchandise.price.amount).toFixed(2)}`
                const lineTotal = `₹${parseFloat(l.cost.totalAmount.amount).toFixed(2)}`
                const imgUrl = l.merchandise.product.featuredImage?.url ?? '/images/product.png'
                return (
                  <li key={l.id} className="flex gap-5 py-6">
                    <div className="h-24 w-20 shrink-0 overflow-hidden bg-cream">
                      <img src={imgUrl} alt={l.merchandise.product.title} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-serif text-base leading-tight">{l.merchandise.product.title}</p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-smoke">{l.merchandise.title}</p>
                          <p className="mt-0.5 text-sm text-umber/60">{price} each</p>
                        </div>
                        <p className="font-serif text-base">{lineTotal}</p>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="flex items-center border border-umber/20">
                          <button onClick={() => updateQty(l.id, l.quantity - 1)} disabled={loading} className="px-3 py-1 text-sm hover:bg-cream disabled:opacity-40">−</button>
                          <span className="w-8 text-center text-xs">{l.quantity}</span>
                          <button onClick={() => updateQty(l.id, l.quantity + 1)} disabled={loading} className="px-3 py-1 text-sm hover:bg-cream disabled:opacity-40">+</button>
                        </div>
                        <button onClick={() => removeLine(l.id)} disabled={loading} className="text-[10px] uppercase tracking-[0.25em] text-smoke hover:text-umber hover:underline disabled:opacity-40">Remove</button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-umber/10 px-8 py-6 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.3em] text-umber">Subtotal</p>
              <p className="font-serif text-2xl">₹{subtotal.toFixed(2)}</p>
            </div>
            <p className="text-[10px] font-light tracking-wide text-smoke">
              GST included · Shipping &amp; COD calculated at checkout · Free shipping on prepaid orders ₹499+
            </p>
            <button
              onClick={checkout}
              disabled={loading}
              className="w-full bg-bronze py-4 text-[11px] uppercase tracking-[0.35em] text-ivory transition-colors hover:bg-umber disabled:opacity-50"
            >
              {loading ? 'Please wait…' : 'Proceed to Checkout →'}
            </button>
            <p className="text-center text-[10px] text-umber/40">Redirects to Shopify secure checkout</p>
          </div>
        )}
      </aside>
    </div>
  )
}
