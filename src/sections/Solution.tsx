import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../hooks/useSmoothScroll'

const STATS = [
  { number: '2%', label: 'Kojic Acid', desc: 'Clinically effective concentration' },
  { number: '2–4', label: 'Weeks', desc: 'Visible results with daily use at bed time' },
  { number: '50+', label: 'Years', desc: 'Legacy of trusted eye care since 1973' },
  { number: '15g', label: 'Under Eye Gel', desc: 'Lightweight, Non-Greasy, Fast-Absorbing Formula' },
]

export default function Solution() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.sol-fade', {
        autoAlpha: 0,
        y: 24,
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
        <div className="sol-fade mb-12 text-center">
          <h2 className="font-serif text-3xl font-bold text-umber md:text-4xl lg:text-5xl">
            <strong>Science Behind Eyecojic Gel</strong>
          </h2>
        </div>

        {/* stats grid */}
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          {STATS.map((s, i) => {
            const bgs = [
              'bg-[#fff3e8] border-bronze/50',
              'bg-[#fce9ed] border-pink-300',
              'bg-[#e8f5e9] border-green-300',
              'bg-[#e3f2fd] border-blue-300',
            ]
            return (
              <div key={s.label} className={`sol-fade rounded-2xl border-2 ${bgs[i]} p-6 text-center shadow-md`}>
                <p className="font-serif text-4xl font-bold text-bronze md:text-5xl">{s.number}</p>
                <p className="mt-2 text-base font-bold text-umber">{s.label}</p>
                <p className="mt-1 text-sm font-semibold leading-snug text-umber/80">{s.desc}</p>
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
