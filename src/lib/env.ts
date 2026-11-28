/**
 * Validates the public environment at startup so a missing variable fails
 * loudly with a clear message instead of as a confusing network error later.
 *
 * Plain checks instead of Zod on purpose: this module runs on every page load,
 * and importing Zod here put the whole library in the startup bundle. Zod is
 * still used by the forms, which are lazy-loaded.
 */
function isUrl(value: string): boolean {
  try {
    new URL(value)
    return true
  } catch {
    return false
  }
}

export function readEnv(source: Record<string, unknown>) {
  const url = source.VITE_SUPABASE_URL
  const anonKey = source.VITE_SUPABASE_ANON_KEY
  const problems: string[] = []

  if (typeof url !== 'string' || !isUrl(url)) problems.push('VITE_SUPABASE_URL must be a URL')
  if (typeof anonKey !== 'string' || anonKey.length === 0) {
    problems.push('VITE_SUPABASE_ANON_KEY is required')
  }

  if (problems.length > 0 || typeof url !== 'string' || typeof anonKey !== 'string') {
    throw new Error(
      `Invalid environment variables. Copy .env.example to .env and fill it in.\n${problems.map((p) => `✖ ${p}`).join('\n')}`,
    )
  }

  return { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: anonKey }
}

export const env = readEnv(import.meta.env)
