import { useRef } from 'react'

const VIDEOS = [
  { src: '/video1.mp4', label: 'Real results in 2 weeks' },
  { src: '/video2.mp4', label: 'Under-eye transformation' },
  { src: '/video3.mp4', label: 'Daily ritual review' },
  { src: '/video4.mp4', label: 'Dermatologist recommended' },
]

export default function InfluencerVideos() {
  return (
    <section className="w-full bg-white py-10 md:py-16">
      <div className="mx-auto max-w-7xl px-5 md:px-10">

        {/* heading */}
        <div className="mb-8 text-center">
          <h2 className="font-serif text-3xl font-bold text-umber md:text-4xl lg:text-5xl">
            What People <span className="text-[#C40F4A]">Are Saying</span>
          </h2>
        </div>

        {/* 4 videos in a row */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {VIDEOS.map((v, i) => (
            <div key={i} className="flex flex-col gap-2">
              <div className="relative overflow-hidden rounded-2xl bg-[#fdf6f0]" style={{ aspectRatio: '9/16' }}>
                <video
                  src={v.src}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover object-top"
                  onMouseEnter={e => (e.currentTarget as HTMLVideoElement).play()}
                  onMouseLeave={e => { (e.currentTarget as HTMLVideoElement).pause(); (e.currentTarget as HTMLVideoElement).currentTime = 0 }}
                  onTouchStart={e => (e.currentTarget as HTMLVideoElement).play()}
                />
                {/* play icon overlay */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-60">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80">
                    <svg className="h-4 w-4 text-umber ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              </div>
              <p className="text-center text-xs font-light text-umber/60">{v.label}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
