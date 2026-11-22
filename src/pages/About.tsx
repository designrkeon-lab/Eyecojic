import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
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
              {[['1973', 'Founded'], ['250+', 'Employees'], ['Pan-India', 'Presence'], ['2 Offices', 'Prayagraj & Noida']].map(([stat, label]) => (
                <div key={label} className="rounded-lg border border-umber/10 p-5 text-center">
                  <p className="font-serif text-3xl font-light text-bronze">{stat}</p>
                  <p className="mt-1 text-sm font-semibold uppercase tracking-widest text-umber/50">{label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="self-center space-y-4 text-base font-light leading-relaxed text-umber/70">
            <p>
              RLS is a trusted indigenous name in the ophthalmic industry of India, committed to preserving and restoring the health of millions by providing a wide range of high quality, accessible and affordable products.
            </p>
            <p>
              RLS was started in the year 1973 and has a strong pan-India presence. RLS has more than 250 employees with its Head Office at Prayagraj (Uttar Pradesh, India) and Corporate Office in Noida (Uttar Pradesh).
            </p>
            <p>
              We are an ambitious and fast-growing ophthalmology player, commercializing a wide portfolio of products. Our promise is to deliver high-quality products and to spread innovation, knowledge, and advancement towards better EYE health. RLS fosters a unique network in the ophthalmology space which enables ophthalmologists at clinics, hospitals, and medical centres to provide patients with the highest quality of eye care.
            </p>
          </div>
        </div>

        {/* 2. SCIENCE */}
        <div className="about-reveal mb-14 border-t border-umber/10 pt-14">
          <h2 className="font-serif text-3xl font-bold leading-snug text-umber md:text-4xl mb-8 text-center">
            The Science Of Beautiful Eyes.
          </h2>
          <div className="grid grid-cols-1 gap-5 text-base font-light leading-relaxed text-umber/70 md:grid-cols-2 md:gap-10">
            <div className="space-y-4">
              <p>
                Eyecojic under eye care is from the house of R'Keon Life Sciences. Eyecojic has been formulated after intensive research and development with a team of specialists &amp; scientists/experts dealing with eye issues.
              </p>
              <p>
                Eyecojic is the result of RLS's conscious decision to diversify its product range from pure ophthalmic products into other allied eye-related products. Eyecojic contains all-natural ingredients like kojic acid and Vitamin E.
              </p>
            </div>
            <div className="space-y-4">
              <p>
                Experience the power of nature's purest solutions with exceptional purity and feel the extraordinary results. Our products exuberate all of the performance but none of the toxins and effectively work with your under eye, not against it, to provide visible, proven, beautiful results for every dark circle.
              </p>
              <p>
                These custom-made blends optimize your skin's ability to strengthen and repair itself, working in total synergy with the body.
              </p>
            </div>
          </div>
        </div>

        {/* 3. HERO — Welcome + CTA */}
        <div className="about-reveal mb-14 grid grid-cols-1 items-center gap-10 border-t border-umber/10 pt-14 md:grid-cols-2 md:gap-16">
          <div>
            <h1 className="font-serif text-4xl font-bold leading-tight text-umber md:text-5xl lg:text-6xl">
              Welcome To The World<br />
              <span className="text-[#C40F4A]">Of Eyecojic.</span>
            </h1>
            <p className="mt-6 max-w-md text-base font-light leading-relaxed text-umber/70">
              Eyecojic under eye care from the house of R'Keon Life Sciences, bringing nature's purest solutions to your daily eye care routine.
            </p>
            <Link
              to="/products"
              className="mt-8 inline-flex items-center gap-3 bg-bronze px-8 py-3.5 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-umber"
            >
              Explore Products
            </Link>
          </div>
          <div className="overflow-hidden rounded-2xl border border-umber/10 bg-white">
            <img
              src="/images/about.png"
              alt="Eyecojic Under Eye Gel"
              className="h-64 w-full object-contain p-8 md:h-96"
            />
          </div>
        </div>

      </div>
    </section>
  )
}
