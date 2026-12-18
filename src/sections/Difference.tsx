import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { gsap } from '../hooks/useSmoothScroll'

const POINTS = [
  { title: 'Clinically Proven', body: 'Kojic Acid targets melanin at the source to visibly reduce dark circles and pigmentation.' },
  { title: 'Brightens and Revives', body: 'Restores radiance to dull, tired-looking under-eye skin with every use.' },
  { title: 'Lightweight and Fast-Absorbing', body: 'Absorbs instantly. No greasiness, no stickiness, just comfort.' },
  { title: 'Gentle Enough for Daily Use', body: 'Safe for sensitive skin. Best used at bedtime for optimal results.' },
]

export default function Difference() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.diff-fade', {
        autoAlpha: 0,
        y: 28,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: 'top 78%' },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="w-full bg-white py-8 md:py-12">
      <div className="mx-auto max-w-5xl px-5 md:px-10">

        {/* header */}
        <div className="diff-fade mb-10 text-center">
          <h2 className="font-serif text-3xl font-bold text-umber md:text-4xl lg:text-5xl">
            Eyecojic Gel (Cojic Acid + Vitamin E)
          </h2>
        </div>

        {/* product image + points stacked properly on mobile */}
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16">

          {/* image */}
          <div className="diff-fade flex justify-center">
            <div className="w-full max-w-xs overflow-hidden rounded-2xl bg-[#fce9ed] p-8 md:max-w-sm">
              <img
                src="/images/product.png"
                alt="Eyecojic Under Eye Gel"
                loading="lazy"
                decoding="async"
                className="h-auto w-full object-contain"
              />
            </div>
          </div>

          {/* points */}
          <div className="flex flex-col gap-6">
            {POINTS.map((p) => (
              <div key={p.title} className="diff-fade flex items-start gap-4">
                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-bronze">
                  <svg className="h-3 w-3 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                </span>
                <div>
                  <p className="text-base font-semibold uppercase tracking-widest text-umber">{p.title}</p>
                  <p className="mt-1 text-base font-light leading-relaxed text-umber/70">{p.body}</p>
                </div>
              </div>
            ))}

            <div className="diff-fade mt-4">
              <Link
                to="/products"
                className="inline-flex items-center gap-3 bg-bronze px-8 py-3.5 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-umber"
              >
                Shop Now
              </Link>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
