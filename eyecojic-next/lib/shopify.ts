/**
 * Shopify Storefront API client
 * Uses the PUBLIC Storefront token — safe for browser and server.
 * Never put the Admin API token here.
 */

const DOMAIN  = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN!
const TOKEN   = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN!
const VERSION = process.env.NEXT_PUBLIC_SHOPIFY_API_VERSION ?? '2025-01'
const ENDPOINT = `https://${DOMAIN}/api/${VERSION}/graphql.json`

export async function shopifyFetch<T>(
  query: string,
  variables: Record<string, unknown> = {},
  cache: RequestCache = 'no-store',
): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': TOKEN,
    },
    body: JSON.stringify({ query, variables }),
    cache,
  })

  if (!res.ok) {
    throw new Error(`Shopify fetch failed: ${res.status} ${res.statusText}`)
  }

  const json = await res.json()

  if (json.errors?.length) {
    throw new Error(`Shopify GraphQL error: ${JSON.stringify(json.errors)}`)
  }

  return json.data as T
}
