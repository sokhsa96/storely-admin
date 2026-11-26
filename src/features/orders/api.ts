import { toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'

/** Number of pending orders, for the sidebar badge. `head: true` fetches only the count. */
export async function getPendingOrdersCount(): Promise<number> {
  const { count, error } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending')
  if (error) throw toAppError(error)
  return count ?? 0
}
