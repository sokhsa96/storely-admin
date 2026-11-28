import { ImageIcon } from 'lucide-react'

/** A small square product image, or a placeholder icon. Decorative: the name is next to it. */
export function ProductThumb({ src }: { src: string | null }) {
  return src ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      className="size-10 shrink-0 rounded-md border object-cover"
    />
  ) : (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
      <ImageIcon className="size-4" aria-hidden="true" />
    </div>
  )
}
