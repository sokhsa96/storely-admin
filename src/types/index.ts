import type { Enums, Tables } from './database'

/** App-level types derived from the generated database types. */

export type AppRole = Enums<'app_role'>
export type OrderStatus = Enums<'order_status'>

export type Profile = Pick<Tables<'profiles'>, 'id' | 'email' | 'full_name' | 'avatar_url' | 'role'>
