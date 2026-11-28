import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../hooks/useSmoothScroll'

const PROBLEMS = [
  'Dark circles makeup cannot hide',
  'Puffiness and under-eye bags',
  'Fine lines and dryness',
  'Creams too heavy or harsh',
]

export default function WhyEyes() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.why-fade', {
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
      <div className="mx-auto max-w-6xl px-5 md:px-10">

        {/* title — centered at top */}
        <h2 className="why-fade mb-10 text-center font-serif text-3xl font-bold text-umber md:text-4xl lg:text-5xl">
          <strong>Why Your Under-Eye Area Still Looks Tired</strong>
        </h2>

        {/* two column: text left, image right */}
        <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-2 md:gap-16">

          {/* LEFT: problem + frustration */}
          <div className="why-fade flex flex-col gap-8">

            {/* The Problem */}
            <div>
              <h3 className="mb-4 font-serif text-3xl font-bold text-bronze md:text-4xl">The Problem</h3>
              <ul className="space-y-3">
                {PROBLEMS.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-lg text-umber/80">
                    <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-bronze" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            {/* The Frustration */}
            <div>
              <h3 className="mb-4 font-serif text-3xl font-bold text-bronze md:text-4xl">The Frustration</h3>
              <p className="mb-2 text-lg font-semibold text-umber">
                You have tried every eye cream.
              </p>
              <p className="text-lg leading-relaxed text-umber/70">
                Most sit on the surface instead of absorbing. Dark circles stay. Puffiness returns. Nothing seems to work.
              </p>
            </div>

          </div>

          {/* RIGHT: image */}
          <div className="why-fade flex justify-center md:justify-end">
            <img
              src="/images/dark circle.png"
              alt="Under-eye dark circles"
              loading="lazy"
              decoding="async"
              className="h-auto w-full max-w-xs rounded-2xl object-cover md:max-w-sm"
            />
          </div>

        </div>
      </div>
    </section>
  )
}
