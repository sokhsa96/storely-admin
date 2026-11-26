import { z } from 'zod'

/** Messages are i18n keys; the form translates them when rendering. */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'auth.validation.emailRequired')
    .pipe(z.email('auth.validation.emailInvalid')),
  password: z.string().min(1, 'auth.validation.passwordRequired'),
})

export type LoginValues = z.infer<typeof loginSchema>

export const DEMO_ACCOUNTS = [
  { role: 'admin', email: 'admin@storely.demo', password: 'Demo@12345' },
  { role: 'staff', email: 'staff@storely.demo', password: 'Demo@12345' },
] as const
