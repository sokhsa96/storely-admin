import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'

export interface FormControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
  'aria-required'?: boolean
}

interface FormFieldProps {
  label: string
  /** i18n key from the Zod schema (or a translated message). */
  error?: string
  description?: string
  required?: boolean
  className?: string
  /** Receives the id and ARIA props to spread on the input. */
  children: (control: FormControlProps) => ReactNode
}

/**
 * Label + control + description + error, wired together with ids so screen
 * readers announce the description and the error with the input.
 */
export function FormField({
  label,
  error,
  description,
  required,
  className,
  children,
}: FormFieldProps) {
  const { t } = useTranslation()
  const id = useId()
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`
  const describedBy = [description && descriptionId, error && errorId].filter(Boolean).join(' ')

  return (
    <Field data-invalid={Boolean(error)} className={className}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && (
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        )}
      </FieldLabel>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
        ...(required ? { 'aria-required': true } : {}),
      })}
      {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
      <FieldError id={errorId}>{error && t(error)}</FieldError>
    </Field>
  )
}
