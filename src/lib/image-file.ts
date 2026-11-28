/**
 * Image upload rules shared by product images and avatars. They mirror the
 * Storage buckets' own limits (see the storage migration), so a bad file is
 * rejected before it's uploaded.
 */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/** Returns an i18n error key, or null when the file is acceptable. */
export function validateImageFile(file: File): string | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return 'validation.imageType'
  if (file.size > MAX_IMAGE_BYTES) return 'validation.imageSize'
  return null
}

/** File extension for an accepted image type. */
export function imageExtension(file: File): string {
  return EXTENSIONS[file.type] ?? 'jpg'
}

/** Public Storage URL → object path inside `bucket`, or null if it isn't one of ours. */
export function getStoragePath(url: string, bucket: string): string | null {
  const marker = `/storage/v1/object/public/${bucket}/`
  const index = url.indexOf(marker)
  return index === -1 ? null : decodeURIComponent(url.slice(index + marker.length))
}
