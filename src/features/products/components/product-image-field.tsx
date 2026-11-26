import { ImageIcon, ImageUpIcon, Loader2Icon, RefreshCwIcon, Trash2Icon } from 'lucide-react'
import { useId, useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { IMAGE_TYPES, validateImageFile, type ProductImageValue } from '../schema'

interface ProductImageFieldProps {
  value: ProductImageValue
  onChange: (value: ProductImageValue) => void
  /** i18n key of a schema error, if any. */
  error?: string
  /** True while the form is saving (the upload happens on save). */
  isUploading?: boolean
  disabled?: boolean
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('read failed'))
    reader.readAsDataURL(file)
  })
}

/**
 * Drag & drop or click to pick an image. The file is validated and previewed
 * here; it's uploaded to Storage when the form is saved, so cancelling the
 * form never leaves orphan files behind.
 */
export function ProductImageField({
  value,
  onChange,
  error,
  isUploading = false,
  disabled = false,
}: ProductImageFieldProps) {
  const { t } = useTranslation()
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)

  const shownError = pickError ?? error
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const preview = value.preview ?? value.url
  const isBusy = disabled || isUploading

  const pick = async (file: File | undefined) => {
    if (!file) return
    const problem = validateImageFile(file)
    setPickError(problem)
    if (problem) return
    const dataUrl = await readAsDataUrl(file)
    onChange({ url: value.url, file, preview: dataUrl })
  }

  const remove = () => {
    setPickError(null)
    onChange({ url: null, file: null, preview: null })
    if (inputRef.current) inputRef.current.value = ''
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (!isBusy) void pick(event.dataTransfer.files[0])
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        disabled={isBusy}
        onChange={(event) => void pick(event.target.files?.[0])}
      />

      <div
        onDragOver={(event) => {
          event.preventDefault()
          if (!isBusy) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        data-testid="image-dropzone"
        className={cn(
          'relative flex aspect-square w-full max-w-64 items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-muted/40 transition-colors',
          isDragging && 'border-primary bg-accent',
          shownError && 'border-destructive',
        )}
      >
        {preview ? (
          <img
            src={preview}
            alt={t('products.image.previewAlt')}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 p-4 text-center text-sm text-muted-foreground">
            <ImageIcon className="size-8" aria-hidden="true" />
            <span>{t('products.image.dropHere')}</span>
          </div>
        )}

        {isUploading && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 text-sm"
            role="status"
          >
            <Loader2Icon className="size-6 animate-spin" aria-hidden="true" />
            {t('products.image.uploading')}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          aria-describedby={[hintId, shownError && errorId].filter(Boolean).join(' ')}
        >
          {preview ? <RefreshCwIcon aria-hidden="true" /> : <ImageUpIcon aria-hidden="true" />}
          {t(preview ? 'products.image.replace' : 'products.image.choose')}
        </Button>
        {preview && (
          <Button type="button" variant="ghost" size="sm" disabled={isBusy} onClick={remove}>
            <Trash2Icon aria-hidden="true" />
            {t('products.image.remove')}
          </Button>
        )}
      </div>

      <p id={hintId} className="text-xs text-muted-foreground">
        {t('products.image.hint')}
      </p>
      {shownError && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {t(shownError)}
        </p>
      )}
    </div>
  )
}
