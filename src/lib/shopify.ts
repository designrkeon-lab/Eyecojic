const DOMAIN = 'mcvunk-rx.myshopify.com'
const TOKEN = '69cf750526727e5240c49f979c1b1393'
const VERSION = '2025-01'
const ENDPOINT = `https://${DOMAIN}/api/${VERSION}/graphql.json`

export async function shopifyFetch<T>(
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`Shopify ${res.status}`)
  const json = await res.json()
  if (json.errors?.length) throw new Error(JSON.stringify(json.errors))
  return json.data as T
}

// ── Cart mutations ──────────────────────────────────────────────────────────

const CART_FRAGMENT = `
  fragment CartFields on Cart {
    id checkoutUrl totalQuantity
    lines(first:50){nodes{
      id quantity
      merchandise{...on ProductVariant{
        id title
        price{amount currencyCode}
        product{title handle featuredImage{url}}
      }}
      cost{totalAmount{amount currencyCode}}
    }}
    cost{subtotalAmount{amount currencyCode}}
  }
`

export async function cartCreate(lines: {merchandiseId:string;quantity:number}[]) {
  type R = { cartCreate: { cart: ShopifyCart; userErrors: {message:string}[] } }
  const d = await shopifyFetch<R>(`
    mutation cartCreate($input:CartInput!){
      cartCreate(input:$input){ cart{...CartFields} userErrors{message} }
    }${CART_FRAGMENT}
  `, { input: { lines } })
  if (d.cartCreate.userErrors.length) throw new Error(d.cartCreate.userErrors[0].message)
  return d.cartCreate.cart
}

export async function cartLinesAdd(cartId:string, lines:{merchandiseId:string;quantity:number}[]) {
  type R = { cartLinesAdd: { cart: ShopifyCart; userErrors: {message:string}[] } }
  const d = await shopifyFetch<R>(`
    mutation cartLinesAdd($cartId:ID!,$lines:[CartLineInput!]!){
      cartLinesAdd(cartId:$cartId,lines:$lines){ cart{...CartFields} userErrors{message} }
    }${CART_FRAGMENT}
  `, { cartId, lines })
  if (d.cartLinesAdd.userErrors.length) throw new Error(d.cartLinesAdd.userErrors[0].message)
  return d.cartLinesAdd.cart
}

export async function cartLinesUpdate(cartId:string, lines:{id:string;quantity:number}[]) {
  type R = { cartLinesUpdate: { cart: ShopifyCart; userErrors: {message:string}[] } }
  const d = await shopifyFetch<R>(`
    mutation cartLinesUpdate($cartId:ID!,$lines:[CartLineUpdateInput!]!){
      cartLinesUpdate(cartId:$cartId,lines:$lines){ cart{...CartFields} userErrors{message} }
    }${CART_FRAGMENT}
  `, { cartId, lines })
  if (d.cartLinesUpdate.userErrors.length) throw new Error(d.cartLinesUpdate.userErrors[0].message)
  return d.cartLinesUpdate.cart
}

export async function cartLinesRemove(cartId:string, lineIds:string[]) {
  type R = { cartLinesRemove: { cart: ShopifyCart; userErrors: {message:string}[] } }
  const d = await shopifyFetch<R>(`
    mutation cartLinesRemove($cartId:ID!,$lineIds:[ID!]!){
      cartLinesRemove(cartId:$cartId,lineIds:$lineIds){ cart{...CartFields} userErrors{message} }
    }${CART_FRAGMENT}
  `, { cartId, lineIds })
  if (d.cartLinesRemove.userErrors.length) throw new Error(d.cartLinesRemove.userErrors[0].message)
  return d.cartLinesRemove.cart
}

export async function cartGet(cartId:string): Promise<ShopifyCart|null> {
  type R = { cart: ShopifyCart|null }
  const d = await shopifyFetch<R>(`
    query GetCart($cartId:ID!){ cart(id:$cartId){...CartFields} }${CART_FRAGMENT}
  `, { cartId })
  return d.cart
}

export async function getProductByHandle(handle:string) {
  type R = { product: { variants:{ nodes:{ id:string; title:string; availableForSale:boolean; price:{amount:string}; compareAtPrice:{amount:string}|null }[] }; images:{ nodes:{ url:string; altText:string|null }[] } } | null }
  const d = await shopifyFetch<R>(`
    query($handle:String!){
      product(handle:$handle){
        variants(first:10){nodes{
          id title availableForSale
          price{amount currencyCode}
          compareAtPrice{amount currencyCode}
        }}
        images(first:20){nodes{
          url altText
        }}
      }
    }
  `, { handle })
  return d.product
}

// ── Types ───────────────────────────────────────────────────────────────────

export type ShopifyCart = {
  id: string
  checkoutUrl: string
  totalQuantity: number
  lines: { nodes: ShopifyCartLine[] }
  cost: { subtotalAmount: { amount: string; currencyCode: string } }
}

export type ShopifyCartLine = {
  id: string
  quantity: number
  merchandise: {
    id: string
    title: string
    price: { amount: string; currencyCode: string }
    product: { title: string; handle: string; featuredImage: { url: string } | null }
  }
  cost: { totalAmount: { amount: string; currencyCode: string } }
}
