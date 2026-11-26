import { z } from 'zod'

import { SLUG_PATTERN } from '@/lib/slug'

/** Messages are i18n keys. */
export const categorySchema = z.object({
  name_en: z.string().trim().min(1, 'validation.required').max(80, 'validation.tooLong'),
  name_ar: z.string().trim().min(1, 'validation.required').max(80, 'validation.tooLong'),
  slug: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .max(60, 'validation.tooLong')
    .regex(SLUG_PATTERN, 'validation.slugFormat'),
})

export type CategoryFormValues = z.infer<typeof categorySchema>
