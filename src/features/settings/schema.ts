import { z } from 'zod'

/** Your own profile. Messages are i18n keys. */
export const profileSchema = z.object({
  full_name: z.string().trim().min(1, 'validation.required').max(120, 'validation.tooLong'),
})

export type ProfileFormValues = z.infer<typeof profileSchema>
