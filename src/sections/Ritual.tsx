import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../hooks/useSmoothScroll'

const STEPS = [
  {
    n: 'I',
    title: 'TAP',
    body: 'Gently tap the cream around your under-eye area from the inner to outer corner.',
    img: '/images/1.png',
  },
  {
    n: 'II',
    title: 'Apply',
    body: 'Dot a pea-sized amount onto your ring or index finger for the gentlest touch.',
    img: '/images/2.png',
  },
  {
    n: 'III',
    title: 'Refresh',
    body: 'Let it absorb completely to leave your skin feeling hydrated and revived.',
    img: '/images/3.png',
  },
]

export default function Ritual() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.ritual-card', {
        autoAlpha: 0,
        y: 60,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.15,
        scrollTrigger: { trigger: '.ritual-grid', start: 'top 78%' },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section id="ritual" ref={root} className="relative py-8 md:py-12">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="mb-8 flex flex-col items-center text-center">
          <h2 className="font-serif text-4xl font-bold leading-tight md:text-6xl">
            Three Gestures, <em className="italic text-bronze">90 Seconds.</em>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base font-light leading-relaxed text-umber/70">
            Just a few gentle touches to nourish, hydrate and leave your under-eye area looking fresh and radiant.
          </p>
          {/* step labels */}
          <div className="mt-5 flex items-center gap-3 text-base font-bold uppercase tracking-widest text-umber">
            <span className="text-bronze">Tap</span>
            <span className="text-umber/30">—</span>
            <span className="text-bronze">Apply</span>
            <span className="text-umber/30">—</span>
            <span className="text-bronze">Refresh</span>
          </div>
        </div>

        <div className="ritual-grid grid grid-cols-1 gap-px bg-umber/10 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div
              key={s.n}
              className="ritual-card group bg-white p-6 transition-colors duration-700 hover:bg-[#fff5f7] md:p-10"
            >
              <div className="mb-5 h-28 w-full overflow-hidden md:h-36">
                <img
                  src={s.img}
                  alt={s.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <h3 className="font-serif text-2xl font-bold text-umber">
                {s.title}
              </h3>
              <p className="mt-1 inline-block rounded-full bg-bronze px-4 py-1.5 font-serif text-xl font-bold text-white transition-colors duration-700">
                {s.n}
              </p>
              <p className="mt-3 text-base font-light leading-relaxed text-umber/70">
                {s.body}
              </p>
            </div>
          ))}
        </div></div>
    </section>
  )
}
