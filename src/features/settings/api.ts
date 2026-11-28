import { AppError, toAppError } from '@/lib/errors'
import { getStoragePath, imageExtension, validateImageFile } from '@/lib/image-file'
import { supabase } from '@/lib/supabase'

const BUCKET = 'avatars'

/*
 * Your own profile. RLS lets users update only their own row (admins any),
 * and a column-level grant limits the API to name, avatar and role; the
 * role-change trigger stops non-admins from touching their role.
 */

async function updateProfile(
  id: string,
  patch: { full_name?: string; avatar_url?: string | null },
) {
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', id).select('id')
  if (error) throw toAppError(error)
  if (data.length === 0) throw new AppError('permission', 'errors.permission')
}

export function updateOwnName({ id, full_name }: { id: string; full_name: string }) {
  return updateProfile(id, { full_name })
}

/** Best-effort: a leftover file is harmless, so failures here are ignored. */
async function removeAvatarFile(url: string | null) {
  const path = url && getStoragePath(url, BUCKET)
  if (!path) return
  try {
    await supabase.storage.from(BUCKET).remove([path])
  } catch {
    // Ignored on purpose (see above).
  }
}

/**
 * Uploads to `<user-id>/<timestamp>.<ext>` (Storage RLS only allows your own
 * folder, PRD §5.6), points the profile at it, then removes the old file.
 * A new name per upload means browsers and CDNs never show a cached old photo.
 */
export async function changeAvatar({
  userId,
  file,
  previousUrl,
}: {
  userId: string
  file: File
  previousUrl: string | null
}): Promise<string> {
  const problem = validateImageFile(file)
  if (problem) throw new AppError('validation', problem)

  const path = `${userId}/${Date.now()}.${imageExtension(file)}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw toAppError(error)
  const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl

  try {
    await updateProfile(userId, { avatar_url: url })
  } catch (updateError) {
    // Don't leave the just-uploaded file behind if the profile wasn't updated.
    await removeAvatarFile(url)
    throw updateError
  }

  await removeAvatarFile(previousUrl)
  return url
}

export async function removeAvatar({
  userId,
  previousUrl,
}: {
  userId: string
  previousUrl: string | null
}): Promise<void> {
  await updateProfile(userId, { avatar_url: null })
  await removeAvatarFile(previousUrl)
}
