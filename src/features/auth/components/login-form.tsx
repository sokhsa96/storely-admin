import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircleIcon, EyeIcon, EyeOffIcon, Loader2Icon } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toAppError } from '@/lib/errors'

import { useSignIn } from '../queries'
import { loginSchema, type LoginValues } from '../schema'
import { DemoAccounts } from './demo-accounts'

/**
 * Email + password form. On success the AuthProvider receives the new session
 * and LoginPage redirects; this component only submits.
 */
export function LoginForm() {
  const { t } = useTranslation()
  const id = useId()
  const [showPassword, setShowPassword] = useState(false)
  const signIn = useSignIn()

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) => signIn.mutate(values))

  const fillDemo = (email: string, password: string) => {
    form.setValue('email', email, { shouldValidate: true })
    form.setValue('password', password, { shouldValidate: true })
    form.setFocus('password')
  }

  const emailErrorId = `${id}-email-error`
  const passwordErrorId = `${id}-password-error`

  return (
    <div className="space-y-6">
      <form onSubmit={(event) => void onSubmit(event)} noValidate aria-label={t('auth.title')}>
        <FieldGroup>
          {signIn.isError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{t(toAppError(signIn.error).messageKey)}</span>
            </div>
          )}

          <Field data-invalid={Boolean(errors.email)}>
            <FieldLabel htmlFor={`${id}-email`}>{t('auth.email')}</FieldLabel>
            <Input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              dir="ltr"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? emailErrorId : undefined}
              {...form.register('email')}
            />
            <FieldError id={emailErrorId}>
              {errors.email?.message && t(errors.email.message)}
            </FieldError>
          </Field>

          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor={`${id}-password`}>{t('auth.password')}</FieldLabel>
            <div className="relative">
              <Input
                id={`${id}-password`}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                dir="ltr"
                className="pe-10"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? passwordErrorId : undefined}
                {...form.register('password')}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute end-1 top-1/2 -translate-y-1/2"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
              </Button>
            </div>
            <FieldError id={passwordErrorId}>
              {errors.password?.message && t(errors.password.message)}
            </FieldError>
          </Field>

          <Button type="submit" className="w-full" disabled={signIn.isPending}>
            {signIn.isPending && <Loader2Icon className="animate-spin" aria-hidden="true" />}
            {t(signIn.isPending ? 'auth.submitting' : 'auth.submit')}
          </Button>
        </FieldGroup>
      </form>

      <DemoAccounts onFill={fillDemo} />
    </div>
  )
}
