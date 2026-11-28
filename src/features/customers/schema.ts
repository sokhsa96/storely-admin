import { z } from 'zod'

/** Digits with optional +, spaces, dashes and brackets: "+966 53 005 0776", "053-005-0776". */
const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/

/**
 * Editable customer profile (PRD §6.7: name, phone, city). Email is the
 * customer's identity and isn't editable here. Messages are i18n keys.
 */
export const customerSchema = z.object({
  full_name: z.string().trim().min(1, 'validation.required').max(120, 'validation.tooLong'),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || PHONE_PATTERN.test(value), 'validation.phone')
    .transform((value) => value || null),
  city: z
    .string()
    .trim()
    .max(60, 'validation.tooLong')
    .transform((value) => value || null),
})

/** What the inputs hold (strings). */
export type CustomerFormInput = z.input<typeof customerSchema>
/** What gets saved (empty optional fields become null). */
export type CustomerFormValues = z.output<typeof customerSchema>
