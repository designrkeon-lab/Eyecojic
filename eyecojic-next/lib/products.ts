export type Product = {
  slug: string
  name: string
  latin: string
  price: number
  size: string
  category: 'Serums' | 'Creams' | 'Mists' | 'Sets'
  img: string
  badge?: string
  short: string
  description: string
  notes: string[]
  ritual: string
}

export const PRODUCTS: Product[] = [
  {
    slug: 'Eyecojic-under-eye-gel',
    name: 'Eyecojic Under Eye Gel',
    latin: 'Cooling eye care · 15 g',
    price: 349,
    size: '15 g',
    category: 'Serums',
    img: '/images/product.png',
    badge: 'Original formula',
    short: 'A cooling gel that refreshes the delicate under-eye area.',
    description:
      'Eyecojic Under Eye Gel is a light, refreshing treatment made for the delicate skin around the eyes. Apply gently for a bright, rested-looking appearance without heaviness.',
    notes: ['Cooling gel texture · refreshes', 'Gentle daily care · under eyes', 'Lightweight finish · no stickiness'],
    ritual:
      'Apply a small amount beneath the eyes with the fingertip. Pat gently until absorbed and use as part of your daily eye-care routine.',
  },
  {
    slug: 'Eyecojic-daily-care',
    name: 'Eyecojic Daily Care',
    latin: 'Gentle eye-area care',
    price: 599,
    size: '30 g',
    category: 'Creams',
    img: '/images/pack of 2.jpeg',
    short: 'Daily eye care for consistent results.',
    description: 'Gentle daily care formulated with kojic acid and Vitamin E for consistent, visible results.',
    notes: ['Daily use · consistent results', 'Kojic acid · brightens', 'Vitamin E · nourishes'],
    ritual: 'Apply a small amount beneath each eye morning and evening. Pat gently until absorbed.',
  },
  {
    slug: 'Eyecojic-care-set',
    name: 'Eyecojic Care Set',
    latin: 'Under-eye gel · Everyday care',
    price: 849,
    size: '45 g',
    category: 'Sets',
    img: '/images/pack of 3.jpeg',
    badge: 'Best value',
    short: 'Maximum savings with the family pack.',
    description: 'The best value pack for consistent daily eye care. Ideal for the whole family.',
    notes: ['45g total', 'Cooling daily ritual', 'Suitable for everyday use'],
    ritual: 'Apply a small amount beneath each eye morning and evening. Pat gently until absorbed.',
  },
]

export const formatPrice = (n: number) => `₹${n.toFixed(2)}`
