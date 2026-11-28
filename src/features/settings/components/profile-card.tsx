import { zodResolver } from '@hookform/resolvers/zod'
import { ImageUpIcon, Loader2Icon, Trash2Icon } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { FormField } from '@/components/shared/form-field'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toAppError } from '@/lib/errors'
import { IMAGE_TYPES, validateImageFile } from '@/lib/image-file'
import type { Profile } from '@/types'

import { useChangeAvatar, useRemoveAvatar, useUpdateOwnName } from '../queries'
import { profileSchema, type ProfileFormValues } from '../schema'

/**
 * Photo changes save at once (pick → upload → done), like most apps; the
 * name is a normal form with Save.
 */
function AvatarField({ profile }: { profile: Profile }) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const errorId = useId()
  const [pickError, setPickError] = useState<string | null>(null)
  const change = useChangeAvatar()
  const remove = useRemoveAvatar()
  const isBusy = change.isPending || remove.isPending

  const onPick = (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = ''
    if (!file) return
    const problem = validateImageFile(file)
    setPickError(problem)
    if (problem) return
    change.mutate(
      { userId: profile.id, file, previousUrl: profile.avatar_url },
      {
        onSuccess: () => toast.success(t('settings.avatar.updated')),
        onError: (error) => toast.error(t(toAppError(error).messageKey)),
      },
    )
  }

  const onRemove = () => {
    setPickError(null)
    remove.mutate(
      { userId: profile.id, previousUrl: profile.avatar_url },
      {
        onSuccess: () => toast.success(t('settings.avatar.removed')),
        onError: (error) => toast.error(t(toAppError(error).messageKey)),
      },
    )
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative w-fit">
        <UserAvatar user={profile} className="size-20 text-xl" />
        {isBusy && (
          <div
            role="status"
            className="absolute inset-0 flex items-center justify-center rounded-full bg-background/70"
          >
            <Loader2Icon className="size-5 animate-spin" aria-hidden="true" />
            <span className="sr-only">{t('settings.avatar.saving')}</span>
          </div>
        )}
      </div>
      <div className="space-y-2">
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => onPick(event.target.files?.[0])}
          data-testid="avatar-input"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            aria-describedby={[hintId, pickError && errorId].filter(Boolean).join(' ')}
          >
            <ImageUpIcon aria-hidden="true" />
            {t(profile.avatar_url ? 'settings.avatar.change' : 'settings.avatar.upload')}
          </Button>
          {profile.avatar_url && (
            <Button type="button" variant="ghost" size="sm" disabled={isBusy} onClick={onRemove}>
              <Trash2Icon aria-hidden="true" />
              {t('settings.avatar.remove')}
            </Button>
          )}
        </div>
        <p id={hintId} className="text-xs text-muted-foreground">
          {t('settings.avatar.hint')}
        </p>
        {pickError && (
          <p id={errorId} role="alert" className="text-sm text-destructive">
            {t(pickError)}
          </p>
        )}
      </div>
    </div>
  )
}

function NameForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation()
  const save = useUpdateOwnName()
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: profile.full_name },
  })
  const { errors, isSubmitting, isDirty } = form.formState
  const isSaving = isSubmitting || save.isPending

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: profile.id, full_name: values.full_name })
      // The saved value becomes the new baseline, so Save disables again.
      form.reset(values)
      toast.success(t('settings.profile.saved'))
    } catch (error) {
      toast.error(t(toAppError(error).messageKey))
    }
  })

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="contents">
      <CardContent>
        <FormField label={t('settings.profile.name')} error={errors.full_name?.message} required>
          {(control) => (
            <Input
              {...control}
              autoComplete="name"
              className="max-w-sm"
              {...form.register('full_name')}
            />
          )}
        </FormField>
      </CardContent>
      <CardFooter className="justify-end border-t">
        <Button type="submit" disabled={isSaving || !isDirty}>
          {isSaving && <Loader2Icon className="animate-spin" aria-hidden="true" />}
          {t(isSaving ? 'common.saving' : 'common.save')}
        </Button>
      </CardFooter>
    </form>
  )
}

export function ProfileCard({ profile }: { profile: Profile }) {
  const { t } = useTranslation()

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('settings.profile.title')}</h2>
        </CardTitle>
        <CardDescription>{t('settings.profile.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <AvatarField profile={profile} />
      </CardContent>
      <NameForm profile={profile} />
    </Card>
  )
}
