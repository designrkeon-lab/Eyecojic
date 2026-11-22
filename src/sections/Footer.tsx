import { Link } from 'react-router'
import { useState } from 'react'

const MARKETPLACES = [
  { name: 'Amazon', logo: '/images/amazon.svg' },
  { name: 'Flipkart', logo: '/images/flipkart.png' },
  { name: 'Myntra', logo: '/images/myntra.png' },
]

export default function Footer() {
  const [sent, setSent] = useState(false)

  return (
    <footer className="bg-[#4a4a4a] text-white">

      {/* ── MAIN FOOTER ── */}
      <div className="mx-auto max-w-7xl px-6 py-12 md:px-10 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr_1.4fr]">

          {/* col 1: logo + tagline */}
          <div className="flex flex-col gap-4">
            <Link to="/" aria-label="Eyecojic home">
              <img
                src="/images/Eyecojic logo final.png"
                alt="Eyecojic"
                className="h-16 w-auto object-contain"
              />
            </Link>
            <p className="text-sm font-light leading-relaxed text-white/70">
              Rooted in eye care since 1973, bringing gentle and effective under-eye solutions across India.
            </p>
          </div>

          {/* col 2 & 3: company + legal split into two columns */}
          <div>
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">Company</p>
            <ul className="space-y-3">
              {[
                { label: 'Home', to: '/' },
                { label: 'About Us', to: '/about' },
                { label: 'Blogs', to: '/blogs' },
                { label: 'Contact Us', to: '/contact' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm font-light text-white/70 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* col 3: legal links as own column */}
          <div>
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">Legal</p>
            <ul className="space-y-3">
              <li>
                <Link to="/privacy-policy" className="text-sm font-light text-white/70 transition-colors hover:text-white">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms" className="text-sm font-light text-white/70 transition-colors hover:text-white">Terms & Conditions</Link>
              </li>
              <li>
                <Link to="/cookie-policy" className="text-sm font-light text-white/70 transition-colors hover:text-white">Cookie Policy</Link>
              </li>
            </ul>
          </div>

          {/* col 3: buy now with logos */}
          <div>
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">Buy Now</p>
            <ul className="space-y-4">
              {MARKETPLACES.map((m) => (
                <li key={m.name}>
                  <a href="#" className="inline-flex items-center justify-center rounded-md border border-white/20 bg-white px-4 py-2 transition-colors hover:border-white/60">
                    <img src={m.logo} alt={m.name} className="h-5 w-auto object-contain" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* col 4: newsletter */}
          <div>
            <p className="mb-2 text-base font-semibold text-white">Stay Updated</p>
            <p className="mb-5 text-sm font-light text-white/60">
              Get the latest eye care insights and product news.
            </p>
            {sent ? (
              <p className="font-serif italic text-white">Thank you, you're subscribed!</p>
            ) : (
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => { e.preventDefault(); setSent(true) }}
              >
                <input
                  type="email"
                  required
                  placeholder="Your email address"
                  className="flex-1 border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-light text-white placeholder:text-white/35 focus:outline-none focus:border-white/60"
                />
                <button
                  type="submit"
                  className="shrink-0 bg-bronze p-2.5 text-white transition-colors hover:bg-white hover:text-bronze"
                  aria-label="Subscribe"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </button>
              </form>
            )}
          </div>

        </div>
      </div>

      {/* ── BOTTOM BAR — copyright centered ── */}
      <div className="border-t border-white/10 px-6 py-4 md:px-10">
        <p className="text-center text-[11px] font-light text-white/50">© All Rights Reserved to Eyecojic</p>
      </div>

    </footer>
  )
}
