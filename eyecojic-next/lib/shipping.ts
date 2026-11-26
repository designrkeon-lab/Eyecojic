/**
 * Shipping rules for Eyecojic — India only.
 * All values are in PAISE (1 INR = 100 paise) for precision.
 * Update env vars when client confirms final values.
 *
 * Current provisional rules:
 *   - Prepaid ≥ ₹499 → Free shipping
 *   - Prepaid < ₹499 → ₹70 shipping
 *   - COD → ₹70 (covers shipping + COD surcharge combined)
 *   - COD max order value → ₹1100
 *   - Delivery: 2–8 business days within India only
 */

export const SHIPPING = {
  FREE_THRESHOLD_PAISE:
    parseInt(process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD_PAISE ?? '49900'),
  CHARGE_PAISE:
    parseInt(process.env.NEXT_PUBLIC_SHIPPING_CHARGE_PAISE ?? '7000'),
  COD_CHARGE_PAISE:
    parseInt(process.env.NEXT_PUBLIC_COD_CHARGE_PAISE ?? '7000'),
  COD_MAX_ORDER_PAISE:
    parseInt(process.env.NEXT_PUBLIC_COD_MAX_ORDER_PAISE ?? '110000'),
  DELIVERY_ESTIMATE: '2–8 business days',
  COUNTRY: 'India',
} as const

/** Convert paise to INR display string */
export function paiseToINR(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`
}

/**
 * Determine shipping charge for a prepaid order.
 * subtotalPaise: order subtotal in paise
 * Returns charge in paise (0 = free).
 */
export function prepaidShippingCharge(subtotalPaise: number): number {
  return subtotalPaise >= SHIPPING.FREE_THRESHOLD_PAISE ? 0 : SHIPPING.CHARGE_PAISE
}

/** Check if COD is allowed for a given order subtotal in paise */
export function isCODAllowed(subtotalPaise: number): boolean {
  return subtotalPaise <= SHIPPING.COD_MAX_ORDER_PAISE
}
