import { shopifyFetch } from './shopify'
import type { ShopifyMoneyV2, ShopifyImage } from './shopify-queries'

// ─── Types ────────────────────────────────────────────────────────────────────

export type CartLine = {
  id: string                    // Shopify cart line GID
  quantity: number
  merchandise: {
    id: string                  // variant GID
    title: string               // variant title e.g. "Pack of 1"
    price: ShopifyMoneyV2
    compareAtPrice: ShopifyMoneyV2 | null
    product: {
      title: string
      handle: string
      featuredImage: ShopifyImage | null
    }
  }
  cost: {
    totalAmount: ShopifyMoneyV2
  }
}

export type ShopifyCart = {
  id: string
  checkoutUrl: string
  totalQuantity: number
  lines: { nodes: CartLine[] }
  cost: {
    subtotalAmount: ShopifyMoneyV2
    totalAmount: ShopifyMoneyV2
    totalTaxAmount: ShopifyMoneyV2 | null
  }
  discountCodes: { code: string; applicable: boolean }[]
}

// ─── Fragments ────────────────────────────────────────────────────────────────

const CART_FRAGMENT = `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    lines(first: 50) {
      nodes {
        id
        quantity
        merchandise {
          ... on ProductVariant {
            id
            title
            price { amount currencyCode }
            compareAtPrice { amount currencyCode }
            product {
              title
              handle
              featuredImage { url altText width height }
            }
          }
        }
        cost {
          totalAmount { amount currencyCode }
        }
      }
    }
    cost {
      subtotalAmount { amount currencyCode }
      totalAmount { amount currencyCode }
      totalTaxAmount { amount currencyCode }
    }
    discountCodes { code applicable }
  }
`

// ─── Create cart ──────────────────────────────────────────────────────────────

type CartCreateData = { cartCreate: { cart: ShopifyCart; userErrors: { message: string }[] } }

const CART_CREATE = `
  mutation cartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FRAGMENT}
`

export async function cartCreate(
  lines: { merchandiseId: string; quantity: number }[],
): Promise<ShopifyCart> {
  const data = await shopifyFetch<CartCreateData>(CART_CREATE, { input: { lines } })
  if (data.cartCreate.userErrors.length) {
    throw new Error(data.cartCreate.userErrors.map(e => e.message).join(', '))
  }
  return data.cartCreate.cart
}

// ─── Get cart ─────────────────────────────────────────────────────────────────

type CartGetData = { cart: ShopifyCart | null }

const CART_GET = `
  query GetCart($cartId: ID!) {
    cart(id: $cartId) { ...CartFields }
  }
  ${CART_FRAGMENT}
`

export async function cartGet(cartId: string): Promise<ShopifyCart | null> {
  const data = await shopifyFetch<CartGetData>(CART_GET, { cartId })
  return data.cart
}

// ─── Add lines ────────────────────────────────────────────────────────────────

type CartLinesAddData = { cartLinesAdd: { cart: ShopifyCart; userErrors: { message: string }[] } }

const CART_LINES_ADD = `
  mutation cartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FRAGMENT}
`

export async function cartLinesAdd(
  cartId: string,
  lines: { merchandiseId: string; quantity: number }[],
): Promise<ShopifyCart> {
  const data = await shopifyFetch<CartLinesAddData>(CART_LINES_ADD, { cartId, lines })
  if (data.cartLinesAdd.userErrors.length) {
    throw new Error(data.cartLinesAdd.userErrors.map(e => e.message).join(', '))
  }
  return data.cartLinesAdd.cart
}

// ─── Update lines ─────────────────────────────────────────────────────────────

type CartLinesUpdateData = { cartLinesUpdate: { cart: ShopifyCart; userErrors: { message: string }[] } }

const CART_LINES_UPDATE = `
  mutation cartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FRAGMENT}
`

export async function cartLinesUpdate(
  cartId: string,
  lines: { id: string; quantity: number }[],
): Promise<ShopifyCart> {
  const data = await shopifyFetch<CartLinesUpdateData>(CART_LINES_UPDATE, { cartId, lines })
  if (data.cartLinesUpdate.userErrors.length) {
    throw new Error(data.cartLinesUpdate.userErrors.map(e => e.message).join(', '))
  }
  return data.cartLinesUpdate.cart
}

// ─── Remove lines ─────────────────────────────────────────────────────────────

type CartLinesRemoveData = { cartLinesRemove: { cart: ShopifyCart; userErrors: { message: string }[] } }

const CART_LINES_REMOVE = `
  mutation cartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FRAGMENT}
`

export async function cartLinesRemove(
  cartId: string,
  lineIds: string[],
): Promise<ShopifyCart> {
  const data = await shopifyFetch<CartLinesRemoveData>(CART_LINES_REMOVE, { cartId, lineIds })
  if (data.cartLinesRemove.userErrors.length) {
    throw new Error(data.cartLinesRemove.userErrors.map(e => e.message).join(', '))
  }
  return data.cartLinesRemove.cart
}

// ─── Apply discount code ──────────────────────────────────────────────────────

type CartDiscountUpdateData = { cartDiscountCodesUpdate: { cart: ShopifyCart; userErrors: { message: string }[] } }

const CART_DISCOUNT_UPDATE = `
  mutation cartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!]!) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FRAGMENT}
`

export async function cartDiscountCodesUpdate(
  cartId: string,
  discountCodes: string[],
): Promise<ShopifyCart> {
  const data = await shopifyFetch<CartDiscountUpdateData>(
    CART_DISCOUNT_UPDATE,
    { cartId, discountCodes },
  )
  if (data.cartDiscountCodesUpdate.userErrors.length) {
    throw new Error(data.cartDiscountCodesUpdate.userErrors.map(e => e.message).join(', '))
  }
  return data.cartDiscountCodesUpdate.cart
}
