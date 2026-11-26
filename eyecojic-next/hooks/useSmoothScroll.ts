'use client'

import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
}

export { gsap, ScrollTrigger }

export function useSmoothScroll() {
  useEffect(() => {
    let lenis: import('lenis').default | null = null

    const init = async () => {
      const Lenis = (await import('lenis')).default
      lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1.2, touchMultiplier: 2 })
      lenis.on('scroll', ScrollTrigger.update)
      const tick = (time: number) => { lenis?.raf(time * 1000) }
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
      return () => {
        gsap.ticker.remove(tick)
        lenis?.destroy()
      }
    }

    let cleanup: (() => void) | undefined
    init().then((fn) => { cleanup = fn })
    return () => { cleanup?.() }
  }, [])
}
