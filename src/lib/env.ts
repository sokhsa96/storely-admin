import { z } from 'zod'

/**
 * Validates the public environment at startup so a missing variable fails
 * loudly with a clear message instead of as a confusing network error later.
 */
const envSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1),
})

const parsed = envSchema.safeParse(import.meta.env)

if (!parsed.success) {
  throw new Error(
    `Invalid environment variables. Copy .env.example to .env and fill it in.\n${z.prettifyError(parsed.error)}`,
  )
}

export const env = parsed.data
