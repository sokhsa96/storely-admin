import { AppError, toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

import type { CategoryFormValues } from './schema'

export type Category = Pick<Tables<'categories'>, 'id' | 'name_en' | 'name_ar' | 'slug'>

export interface CategoryWithCount extends Category {
  productCount: number
}

/** Categories are few, so the whole list is loaded at once (with product counts). */
export async function listCategories(): Promise<CategoryWithCount[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name_en, name_ar, slug, products(count)')
    .order('name_en')
  if (error) throw toAppError(error)

  return data.map(({ products, ...category }) => ({
    ...category,
    productCount: products[0]?.count ?? 0,
  }))
}

export async function createCategory(values: CategoryFormValues): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert(values)
    .select('id, name_en, name_ar, slug')
    .single()
  if (error) throw toAppError(error)
  return data
}

export async function updateCategory(id: string, values: CategoryFormValues): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .update(values)
    .eq('id', id)
    .select('id, name_en, name_ar, slug')
    .single()
  if (error) throw toAppError(error)
  return data
}

export async function deleteCategory(id: string): Promise<void> {
  const { data, error } = await supabase.from('categories').delete().eq('id', id).select('id')
  if (error) {
    const appError = toAppError(error)
    // products.category_id is `on delete restrict`.
    if (appError.kind === 'in-use') {
      throw new AppError('in-use', 'categories.errors.hasProducts', {
        code: appError.code,
        cause: error,
      })
    }
    throw appError
  }
  // RLS blocks silently (0 rows deleted) instead of raising an error.
  if (data.length === 0) throw new AppError('permission', 'errors.permission')
}
