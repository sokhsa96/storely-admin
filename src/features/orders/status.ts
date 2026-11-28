import { Constants } from '@/types/database'
import type { OrderStatus } from '@/types'

/** Every status, in lifecycle order (from the generated database enum). */
export const ORDER_STATUSES: readonly OrderStatus[] = Constants.public.Enums.order_status

/**
 * Allowed transitions. Mirrors `public.can_transition()` in the order_logic
 * migration, which is the real enforcement; this only decides what the UI offers.
 *   pending → processing → shipped → delivered
 *   pending | processing → cancelled
 */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to)
}

/** The next step forward in fulfilment, or null when the order is finished or cancelled. */
export function getNextStatus(status: OrderStatus): OrderStatus | null {
  return TRANSITIONS[status].find((next) => next !== 'cancelled') ?? null
}

export function canCancel(status: OrderStatus): boolean {
  return canTransition(status, 'cancelled')
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value)
}
