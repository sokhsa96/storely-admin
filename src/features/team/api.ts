import { AppError, toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { AppRole } from '@/types'

export interface TeamMember {
  id: string
  full_name: string
  email: string
  avatar_url: string | null
  role: AppRole
  created_at: string
}

/** Everyone on the team: admins first, then by join date. */
export async function listTeam(): Promise<TeamMember[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, avatar_url, role, created_at')
    // The enum is declared ('admin', 'staff'), so ascending puts admins first.
    .order('role', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) throw toAppError(error)
  return data
}

/**
 * Admin only. The database enforces both rules (the role-change trigger):
 * only admins can change roles, and the last admin can't be demoted
 * (`last_admin` → `errors.lastAdmin`).
 */
export async function updateMemberRole({ id, role }: { id: string; role: AppRole }) {
  const { data, error } = await supabase.from('profiles').update({ role }).eq('id', id).select('id')
  if (error) throw toAppError(error)
  // RLS hides rows the user can't update instead of raising an error.
  if (data.length === 0) throw new AppError('permission', 'errors.permission')
}
