import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { gsap, ScrollTrigger } from '../hooks/useSmoothScroll'

const BADGES = [
  'Kojic Acid Formula',
  'Non-Sticky Gel',
  'Paraben Free',
  'Dermatologist Tested®',
]

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          className={`h-4 w-4 ${i < Math.floor(rating) ? 'text-bronze' : i < rating ? 'text-bronze/50' : 'text-umber/20'}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  )
}

export default function Hero() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-fade', {
        autoAlpha: 0,
        y: 20,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.1,
        delay: 0.2,
      })
      ScrollTrigger.refresh()
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section
      id="top"
      ref={root}
      className="w-full bg-white pt-24 md:pt-28"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-5 md:grid-cols-2 md:gap-4 md:px-10">

        {/* ── LEFT: TEXT ── */}
        <div className="flex flex-col items-center py-8 text-center md:items-start md:py-14 md:text-left md:pl-16">

          {/* heading */}
          <h1 className="hero-fade font-serif text-2xl font-bold leading-[1.15] text-umber md:text-4xl lg:text-5xl">
            <strong>Say No To</strong>
            <br />
            <span className="block pl-10 md:pl-16"><strong className="text-[#C40F4A]">Dark Circles.</strong></span>
          </h1>

          {/* subtext */}
          <p className="hero-fade mt-5 max-w-sm text-base leading-relaxed text-umber/60">
            Eyecojic Under Eye Gel is formulated with 2% Kojic Acid and Vitamin E to visibly reduce dark circles, Smoothen and Brighten skin around the eyes.
          </p>

          {/* CTAs */}
          <div className="hero-fade mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <Link
              to="/products"
              className="bg-bronze px-7 py-3 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-umber"
            >
              Shop Now
            </Link>
            <Link
              to="/about"
              className="border border-umber/25 px-7 py-3 text-sm font-semibold uppercase tracking-widest text-umber transition-colors hover:border-bronze hover:text-bronze"
            >
              Learn More
            </Link>
          </div>

          {/* feature bullets */}
          <div className="hero-fade mt-7 grid grid-cols-2 gap-x-8 gap-y-2">
            {BADGES.map((b) => (
              <div key={b} className="flex items-center gap-2 text-sm text-umber/70">
                <span className="h-1.5 w-1.5 rounded-full bg-bronze" />
                {b}
              </div>
            ))}
          </div>

          {/* rating */}
          <div className="hero-fade mt-7 flex items-center gap-3">
            <Stars rating={4.8} />
            <p className="text-sm text-umber/60">
              <span className="font-semibold text-umber">4.8/5</span> (1 Lakh+ Happy Customers)
            </p>
          </div>

        </div>

        {/* ── RIGHT: IMAGE ── */}
        <div className="relative flex justify-center items-end bg-white pt-6">
          <img
            src="/images/hero.png"
            alt="Eyecojic Under Eye Gel"
            fetchPriority="high"
            loading="eager"
            className="h-auto w-full max-w-[200px] object-contain md:max-w-[360px]"
            style={{ backgroundColor: 'white', mixBlendMode: 'multiply' }}
          />
        </div>

      </div>
    </section>
  )
}
