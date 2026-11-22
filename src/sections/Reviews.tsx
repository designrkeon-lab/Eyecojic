import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../hooks/useSmoothScroll'

const REVIEWS = [
  {
    name: 'Priya S.',
    location: 'Mumbai',
    rating: 5,
    text: 'I have been using Eyecojic for 3 weeks and the difference is visible. My dark circles have lightened and the gel feels so light on the skin.',
  },
  {
    name: 'Ananya R.',
    location: 'Bangalore',
    rating: 5,
    text: 'Non-sticky, absorbs instantly and genuinely works. I use it every morning and evening. My under-eye area looks so much brighter now.',
  },
  {
    name: 'Meera K.',
    location: 'Delhi',
    rating: 5,
    text: 'Finally a product that does what it says. Dermatologist recommended this to me and I am so glad I tried it. Worth every rupee.',
  },
  {
    name: 'Divya T.',
    location: 'Chennai',
    rating: 4,
    text: 'Gentle, effective and easy to use. The cooling texture is perfect for tired eyes. I noticed results within two weeks of daily use.',
  },
  {
    name: 'Sneha M.',
    location: 'Pune',
    rating: 5,
    text: 'The texture is absolutely beautiful. It melts right in. Perfect for my sensitive under-eye area and I can see a real glow difference.',
  },
  {
    name: 'Kavya L.',
    location: 'Hyderabad',
    rating: 5,
    text: 'I was skeptical at first but the results speak for themselves. Lightweight, cooling and my puffiness has reduced significantly.',
  },
]

function Stars({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} className={`h-4 w-4 ${i < count ? 'text-bronze' : 'text-umber/20'}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  )
}

export default function Reviews() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.review-card', {
        autoAlpha: 0,
        y: 24,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: 'top 80%' },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="w-full bg-white py-8 md:py-12">
      <div className="mx-auto max-w-7xl px-5 md:px-10">

        <div className="mb-8 text-center">
          <h2 className="font-serif text-3xl font-bold text-umber md:text-4xl lg:text-5xl">
            What Our <span className="text-[#C40F4A]">Customers</span> Say
          </h2>
        </div>

        {/* scrollable row */}
        <div className="flex gap-5 overflow-x-auto pb-4 md:grid md:grid-cols-3 md:overflow-visible md:pb-0"
          style={{ scrollbarWidth: 'none' }}>
          {REVIEWS.map((r) => (
            <div
              key={r.name}
              className="review-card w-72 shrink-0 rounded-2xl border border-umber/10 p-6 md:w-auto md:shrink"
            >
              <Stars count={r.rating} />
              <p className="mt-4 text-base font-light leading-relaxed text-umber">
                "{r.text}"
              </p>
              <div className="mt-5 border-t border-umber/10 pt-4">
                <p className="text-base font-semibold text-umber">{r.name}</p>
                <p className="mt-0.5 text-sm text-umber/50">{r.location}</p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
