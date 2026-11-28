import { useState } from 'react'

type GalleryImage = { url: string; altText: string | null }

export default function ProductGallery({ images }: { images: GalleryImage[] }) {
  const [active, setActive] = useState(0)

  if (!images.length) return null

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Main image */}
      <div className="relative overflow-hidden rounded-2xl bg-[#fce9ed] w-full" style={{ aspectRatio: '1/1' }}>
        <img
          src={images[active].url}
          alt={images[active].altText ?? 'Eyecojic Under Eye Gel'}
          className="h-full w-full object-contain p-6 transition-opacity duration-300"
        />
      </div>

      {/* Thumbnail strip */}
      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {images.map((img, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            className={`shrink-0 h-16 w-16 rounded-lg overflow-hidden border-2 transition-all ${
              active === i ? 'border-bronze' : 'border-umber/10 hover:border-bronze/50'
            }`}
          >
            <img
              src={img.url}
              alt={img.altText ?? `Product image ${i + 1}`}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  )
}
