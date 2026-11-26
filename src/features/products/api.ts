import type { Language } from '@/i18n/languages'
import { AppError, toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

import type {
  ProductFormValues,
  ProductSortColumn,
  ProductStatusFilter,
  ProductStockFilter,
  StockLevel,
} from './schema'

const BUCKET = 'product-images'

export type Product = Omit<Tables<'products'>, 'stock_level'> & { stock_level: StockLevel }

const LIST_COLUMNS =
  'id, sku, name_en, name_ar, price, compare_at_price, stock, low_stock_threshold, stock_level, is_active, image_url, updated_at, category:categories(id, name_en, name_ar)'

export type ProductListItem = Pick<
  Product,
  | 'id'
  | 'sku'
  | 'name_en'
  | 'name_ar'
  | 'price'
  | 'compare_at_price'
  | 'stock'
  | 'low_stock_threshold'
  | 'stock_level'
  | 'is_active'
  | 'image_url'
  | 'updated_at'
> & { category: { id: string; name_en: string; name_ar: string } | null }

export interface ProductListParams {
  search: string
  categoryId: string
  status: ProductStatusFilter | ''
  stock: ProductStockFilter | ''
  sort: { column: ProductSortColumn; desc: boolean }
  page: number
  pageSize: number
  language: Language
}

export interface ProductListResult {
  rows: ProductListItem[]
  count: number
}

/**
 * Removes characters with meaning in PostgREST `or()` filters and LIKE
 * patterns, so a search can't change the query's structure.
 */
export function sanitizeSearch(value: string): string {
  return value
    .replace(/[%_,()"'\\*:.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function toStockLevel(value: string | null): StockLevel {
  return value === 'low' || value === 'out' ? value : 'in'
}

export async function listProducts(params: ProductListParams): Promise<ProductListResult> {
  const { search, categoryId, status, stock, sort, page, pageSize, language } = params

  const buildQuery = (head: boolean) => {
    let query = supabase.from('products').select(LIST_COLUMNS, { count: 'exact', head })

    const term = sanitizeSearch(search)
    if (term)
      query = query.or(`name_en.ilike.%${term}%,name_ar.ilike.%${term}%,sku.ilike.%${term}%`)
    if (categoryId) query = query.eq('category_id', categoryId)
    if (status) query = query.eq('is_active', status === 'active')
    if (stock) query = query.eq('stock_level', stock)
    return query
  }

  const sortColumn =
    sort.column === 'name' ? (language === 'ar' ? 'name_ar' : 'name_en') : sort.column
  const from = (page - 1) * pageSize

  const { data, count, error } = await buildQuery(false)
    .order(sortColumn, { ascending: !sort.desc })
    .order('id') // stable order across pages when values tie
    .range(from, from + pageSize - 1)

  if (error) {
    // PGRST103: the page is past the end (e.g. after deleting the last rows).
    // Return the real count so the page can jump back to the last valid page.
    if (error.code === 'PGRST103') {
      const { count: total, error: countError } = await buildQuery(true)
      if (countError) throw toAppError(countError)
      return { rows: [], count: total ?? 0 }
    }
    throw toAppError(error)
  }

  return {
    rows: data.map((row) => ({ ...row, stock_level: toStockLevel(row.stock_level) })),
    count: count ?? 0,
  }
}

export async function getProduct(id: string): Promise<Product> {
  const { data, error } = await supabase.from('products').select('*').eq('id', id).single()
  if (error) throw toAppError(error)
  return { ...data, stock_level: toStockLevel(data.stock_level) }
}

/** Public URL → object path inside the bucket, or null if it isn't one of ours. */
export function getImagePath(url: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`
  const index = url.indexOf(marker)
  return index === -1 ? null : decodeURIComponent(url.slice(index + marker.length))
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/** Uploads to `products/<product-id>/<timestamp>.<ext>` (PRD §5.6) and returns the public URL. */
export async function uploadProductImage(productId: string, file: File): Promise<string> {
  const path = `products/${productId}/${Date.now()}.${EXTENSIONS[file.type] ?? 'jpg'}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000', // files are never overwritten (new name per upload)
    upsert: false,
  })
  if (error) throw toAppError(error)
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

/**
 * Best-effort cleanup of image files. Storage deletes are admin-only (RLS),
 * so for staff this is a no-op and the old file simply stays in the bucket.
 */
async function removeImages(paths: string[]) {
  if (paths.length === 0) return
  await supabase.storage.from(BUCKET).remove(paths)
}

type ProductFields = Omit<ProductFormValues, 'image'>

function toRow(values: ProductFormValues): ProductFields {
  const { image: _image, ...fields } = values
  return fields
}

function mapWriteError(error: unknown): AppError {
  const appError = toAppError(error)
  // The only unique column on products is `sku`.
  if (appError.kind === 'conflict') {
    return new AppError('conflict', 'products.validation.skuTaken', {
      code: appError.code,
      cause: error,
    })
  }
  return appError
}

/**
 * Creates or updates a product, uploading a newly picked image first.
 * New products get their id up front so the image path can use it.
 */
export async function saveProduct({
  id,
  values,
  previousImageUrl = null,
}: {
  /** Omit to create. */
  id?: string
  values: ProductFormValues
  /** The image URL stored before this edit, so a replaced image can be cleaned up. */
  previousImageUrl?: string | null
}): Promise<Product> {
  const productId = id ?? crypto.randomUUID()

  const imageUrl = values.image.file
    ? await uploadProductImage(productId, values.image.file)
    : values.image.url

  const row = { ...toRow(values), image_url: imageUrl }
  const query = id
    ? supabase.from('products').update(row).eq('id', id)
    : supabase.from('products').insert({ ...row, id: productId })

  const { data, error } = await query.select('*').single()

  if (error) {
    // Don't leave the just-uploaded file behind if the save failed.
    const uploaded = values.image.file && imageUrl ? getImagePath(imageUrl) : null
    if (uploaded) await removeImages([uploaded]).catch(() => undefined)
    throw mapWriteError(error)
  }

  // The image was replaced or removed: delete the old file.
  const previousPath = previousImageUrl ? getImagePath(previousImageUrl) : null
  if (previousPath && previousImageUrl !== data.image_url) {
    await removeImages([previousPath]).catch(() => undefined)
  }

  return { ...data, stock_level: toStockLevel(data.stock_level) }
}

export async function setProductsActive(ids: string[], isActive: boolean): Promise<void> {
  const { error } = await supabase.from('products').update({ is_active: isActive }).in('id', ids)
  if (error) throw toAppError(error)
}

export async function deleteProducts(ids: string[]): Promise<void> {
  const { data, error } = await supabase.from('products').delete().in('id', ids).select('id')
  if (error) {
    const appError = toAppError(error)
    // order_items.product_id is `on delete restrict`: sold products stay for history.
    if (appError.kind === 'in-use') {
      throw new AppError('in-use', 'products.errors.inOrders', {
        code: appError.code,
        cause: error,
      })
    }
    throw appError
  }
  // RLS doesn't raise an error when it blocks a delete; it just deletes
  // nothing. Treat "fewer rows than asked" as a permission problem.
  if (data.length < ids.length) throw new AppError('permission', 'errors.permission')

  // Remove each deleted product's image folder in the background (best
  // effort), so the UI doesn't wait on Storage once the rows are gone.
  void removeImageFolders(ids).catch(() => undefined)
}

async function removeImageFolders(productIds: string[]) {
  const folders = await Promise.all(
    productIds.map(async (id) => {
      const { data } = await supabase.storage.from(BUCKET).list(`products/${id}`)
      return (data ?? []).map((file) => `products/${id}/${file.name}`)
    }),
  )
  await removeImages(folders.flat())
}
