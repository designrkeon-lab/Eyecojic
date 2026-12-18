import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../hooks/useSmoothScroll'

export default function About() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      gsap.from('.about-reveal', {
        autoAlpha: 0,
        y: 32,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.1,
      })
    }, root)
    return () => context.revert()
  }, [])

  return (
    <section ref={root} className="overflow-hidden bg-white pb-16 pt-28 md:pt-40">
      <div className="mx-auto max-w-6xl px-5 md:px-10">

        {/* 1. LEGACY */}
        <div className="about-reveal mb-14 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <h2 className="font-serif text-3xl font-bold leading-snug text-umber md:text-4xl">
              A Legacy Of Eye Care.
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-5">
              {[['1973', 'Founded'], ['250+', 'Employees'], ['PAN – India', 'Presence'], ['2 Offices', 'Prayagraj & Noida']].map(([stat, label]) => (
                <div key={label} className="rounded-lg border border-umber/10 p-5 text-center">
                  <p className="font-serif text-3xl font-light text-bronze">{stat}</p>
                  <p className="mt-1 text-sm font-semibold uppercase tracking-widest text-umber/50">{label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="self-center space-y-4 text-base font-light leading-relaxed text-umber/70">
            <p>
              R'Keon Life Science is a trusted indigenous name in the ophthalmic industry of India, committed to preserving and restoring the health of millions by providing a wide range of high quality, accessible and affordable products.
            </p>
            <p>
              R'Keon Life Science was started in the year 1973 and has a strong PAN – India presence. R'Keon Life Science has more than 250 employees with its Head Office at Prayagraj (Uttar Pradesh, India) and Corporate Office in Noida (Uttar Pradesh).
            </p>
            <p>
              We are an ambitious and fast-growing ophthalmology player, commercializing a wide portfolio of products. Our promise is to deliver high-quality products and to spread innovation, knowledge, and advancement towards better EYE health. R'Keon Life Science fosters a unique network in the ophthalmology space which enables ophthalmologists at clinics, hospitals, and medical centres to provide patients with the highest quality of eye care.
            </p>
          </div>
        </div>

        {/* Know More Button */}
        <div className="about-reveal mt-10 flex justify-center">
          <a
            href="https://rkeon.com/about-us/"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-bronze px-10 py-3.5 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-umber"
          >
            Know More
          </a>
        </div>

      </div>
    </section>
  )
}
