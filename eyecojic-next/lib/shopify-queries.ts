import { shopifyFetch } from './shopify'

// ─── Types ────────────────────────────────────────────────────────────────────

export type ShopifyMoneyV2 = {
  amount: string
  currencyCode: string
}

export type ShopifyImage = {
  url: string
  altText: string | null
  width: number | null
  height: number | null
}

export type ShopifyVariant = {
  id: string                    // Shopify GID e.g. gid://shopify/ProductVariant/12345
  title: string                 // e.g. "Pack of 1 / 15g"
  availableForSale: boolean
  quantityAvailable: number | null
  price: ShopifyMoneyV2
  compareAtPrice: ShopifyMoneyV2 | null
  selectedOptions: { name: string; value: string }[]
  image: ShopifyImage | null
}

export type ShopifyProduct = {
  id: string
  handle: string
  title: string
  description: string
  descriptionHtml: string
  featuredImage: ShopifyImage | null
  images: { nodes: ShopifyImage[] }
  variants: { nodes: ShopifyVariant[] }
  priceRange: {
    minVariantPrice: ShopifyMoneyV2
    maxVariantPrice: ShopifyMoneyV2
  }
}

// ─── Fragments ────────────────────────────────────────────────────────────────

const VARIANT_FRAGMENT = `
  fragment VariantFields on ProductVariant {
    id
    title
    availableForSale
    quantityAvailable
    price { amount currencyCode }
    compareAtPrice { amount currencyCode }
    selectedOptions { name value }
    image { url altText width height }
  }
`

const PRODUCT_FRAGMENT = `
  fragment ProductFields on Product {
    id
    handle
    title
    description
    descriptionHtml
    featuredImage { url altText width height }
    images(first: 10) { nodes { url altText width height } }
    priceRange {
      minVariantPrice { amount currencyCode }
      maxVariantPrice { amount currencyCode }
    }
    variants(first: 20) { nodes { ...VariantFields } }
  }
  ${VARIANT_FRAGMENT}
`

// ─── Get product by handle ────────────────────────────────────────────────────

type ProductByHandleData = { product: ShopifyProduct | null }

const GET_PRODUCT_BY_HANDLE = `
  query GetProductByHandle($handle: String!) {
    product(handle: $handle) {
      ...ProductFields
    }
  }
  ${PRODUCT_FRAGMENT}
`

export async function getProductByHandle(handle: string): Promise<ShopifyProduct | null> {
  const data = await shopifyFetch<ProductByHandleData>(
    GET_PRODUCT_BY_HANDLE,
    { handle },
    'no-store',
  )
  return data.product
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Format a Shopify amount string to INR display string e.g. "₹315.00" */
export function formatShopifyPrice(money: ShopifyMoneyV2): string {
  const amount = parseFloat(money.amount)
  return `₹${amount.toFixed(2)}`
}

/** Calculate discount percentage between compare-at and selling price */
export function discountPercent(
  price: ShopifyMoneyV2,
  compareAt: ShopifyMoneyV2 | null,
): number {
  if (!compareAt) return 0
  const p = parseFloat(price.amount)
  const c = parseFloat(compareAt.amount)
  if (c <= p) return 0
  return Math.round(((c - p) / c) * 100)
}

/** Extract the pack size label from variant title for display */
export function packLabel(variant: ShopifyVariant): string {
  // Shopify variant title is set by the option values joined with " / "
  // e.g. "Pack of 1" or "Pack of 1 / 15g"
  return variant.title
}
