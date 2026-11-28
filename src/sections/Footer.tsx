import { Link } from 'react-router'
import { useState } from 'react'

// ── Update these URLs when client provides them ──────────────────────────────
const SOCIAL = [
  { name: 'Instagram', href: 'https://www.instagram.com/eyecojic', icon: (
    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
    </svg>
  )},
  { name: 'Facebook', href: 'https://www.facebook.com/eyecojic/', icon: (
    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  )},
]

const MARKETPLACES = [
  { name: 'Amazon', logo: '/images/amazon.svg', href: 'https://www.amazon.in/dp/B0B8CKJ4K5' },
  { name: 'Flipkart', logo: '/images/flipkart.png', href: 'https://www.flipkart.com/eyecojic-dark-circles-remover-gel-under-eye-15g-pack-2/p/itm4434a7bab403f?pid=EGLGHGZZMXRBS7K6' },
  { name: 'Myntra', logo: '/images/myntra.png', href: 'https://www.myntra.com/under-eye-creams-and-serums/eyecojic/buy-eyecojic-unisex-set-of-2-kojic-acid-vitamin-e-under-eye-cream-15-g-each/18242638/buy' },
]

export default function Footer() {
  const [sent, setSent] = useState(false)

  return (
    <footer className="bg-[#4a4a4a] text-white">

      {/* ── MAIN FOOTER ── */}
      <div className="mx-auto max-w-7xl px-6 py-12 md:px-10 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr_1.4fr]">

          {/* col 1: logo + tagline + social */}
          <div className="flex flex-col gap-4">
            <Link to="/" aria-label="Eyecojic home">
              <img src="/images/Eyecojic logo final.png" alt="Eyecojic" className="h-16 w-auto object-contain" />
            </Link>
            <p className="text-sm font-light leading-relaxed text-white/70">
              Rooted in eye care since 1973, bringing gentle and effective under-eye solutions across India.
            </p>
            {/* social icons */}
            <div className="flex items-center gap-3 mt-1">
              {SOCIAL.map(s => (
                <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white/70 transition-colors hover:border-bronze hover:text-bronze"
                  aria-label={s.name}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* col 2: company */}
          <div>
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">Company</p>
            <ul className="space-y-3">
              {[
                { label: 'Home', to: '/' },
                { label: 'About Us', to: '/about' },
                { label: 'Blogs', to: '/blogs' },
                { label: 'Contact Us', to: '/contact' },
              ].map(l => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm font-light text-white/70 hover:text-white">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* col 3: legal */}
          <div>
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">Legal</p>
            <ul className="space-y-3">
              <li><Link to="/privacy-policy" className="text-sm font-light text-white/70 hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="text-sm font-light text-white/70 hover:text-white">Terms & Conditions</Link></li>
              <li><Link to="/cookie-policy" className="text-sm font-light text-white/70 hover:text-white">Cookie Policy</Link></li>
            </ul>
          </div>

          {/* col 4: buy now with logos — real links */}
          <div>
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">Buy Now</p>
            <ul className="space-y-4">
              {MARKETPLACES.map(m => (
                <li key={m.name}>
                  <a href={m.href} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-md border border-white/20 bg-white px-4 py-2 transition-colors hover:border-bronze"
                  >
                    <img src={m.logo} alt={m.name} className="h-5 w-auto object-contain" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* col 5: newsletter */}
          <div>
            <p className="mb-2 text-base font-semibold text-white">Stay Updated</p>
            <p className="mb-5 text-sm font-light text-white/60">Get the latest eye care insights and product news.</p>
            {sent ? (
              <p className="font-serif italic text-white">Thank you, you're subscribed!</p>
            ) : (
              <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); setSent(true) }}>
                <input type="email" required placeholder="Your email address"
                  className="flex-1 border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-light text-white placeholder:text-white/35 focus:outline-none focus:border-white/60"
                />
                <button type="submit" className="shrink-0 bg-bronze p-2.5 text-white hover:bg-white hover:text-bronze" aria-label="Subscribe">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </button>
              </form>
            )}
          </div>

        </div>
      </div>

      {/* ── BOTTOM BAR ── */}
      <div className="border-t border-white/10 px-6 py-4 md:px-10">
        <p className="text-center text-[11px] font-light text-white/50">© All Rights Reserved to Eyecojic</p>
      </div>

    </footer>
  )
}
