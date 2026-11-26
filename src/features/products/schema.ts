import { z } from 'zod'

/**
 * Product form schema. Inputs are strings (what <input> gives us); the schema
 * trims, converts and validates them into the shape the database expects.
 * Messages are i18n keys.
 */

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

/** Returns an i18n error key, or null when the file is acceptable. */
export function validateImageFile(file: File): string | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type))
    return 'products.validation.imageType'
  if (file.size > MAX_IMAGE_BYTES) return 'products.validation.imageSize'
  return null
}

/** `abort` stops further checks on an empty value, so it reports "required" only. */
const REQUIRED = { error: 'validation.required', abort: true } as const

const MAX_MONEY = 99_999_999.99 // numeric(10,2)
const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/
const INTEGER_PATTERN = /^\d+$/

const requiredText = (max: number) =>
  z.string().trim().min(1, REQUIRED).max(max, 'validation.tooLong')

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, 'validation.tooLong')
    .transform((value) => value || null)

const requiredMoney = z
  .string()
  .trim()
  .min(1, REQUIRED)
  .regex(MONEY_PATTERN, 'validation.money')
  .transform(Number)
  .pipe(z.number().max(MAX_MONEY, 'validation.tooLarge'))

const optionalMoney = z
  .string()
  .trim()
  .refine((value) => value === '' || MONEY_PATTERN.test(value), 'validation.money')
  .transform((value) => (value === '' ? null : Number(value)))
  .pipe(z.number().max(MAX_MONEY, 'validation.tooLarge').nullable())

const requiredCount = z
  .string()
  .trim()
  .min(1, REQUIRED)
  .regex(INTEGER_PATTERN, 'validation.wholeNumber')
  .transform(Number)
  .pipe(z.number().max(1_000_000, 'validation.tooLarge'))

const optionalPositiveInt = z
  .string()
  .trim()
  .refine((value) => value === '' || INTEGER_PATTERN.test(value), 'validation.wholeNumber')
  .transform((value) => (value === '' ? null : Number(value)))
  .pipe(z.number().min(1, 'validation.positive').max(100_000, 'validation.tooLarge').nullable())

/** Current image state: an existing URL, a newly picked file (with a preview), or nothing. */
export const productImageSchema = z.object({
  url: z.string().nullable(),
  file: z
    .instanceof(File)
    .nullable()
    .superRefine((file, ctx) => {
      const error = file && validateImageFile(file)
      if (error) ctx.addIssue({ code: 'custom', message: error })
    }),
  preview: z.string().nullable(),
})

export type ProductImageValue = z.infer<typeof productImageSchema>

export const productSchema = z
  .object({
    name_en: requiredText(120),
    name_ar: requiredText(120),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(1, REQUIRED)
      .max(40, 'validation.tooLong')
      .regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, 'products.validation.skuFormat'),
    category_id: z.string().min(1, REQUIRED),
    price: requiredMoney,
    compare_at_price: optionalMoney,
    stock: requiredCount,
    low_stock_threshold: requiredCount,
    size_ml: optionalPositiveInt,
    description_en: optionalText(2000),
    description_ar: optionalText(2000),
    is_active: z.boolean(),
    image: productImageSchema,
  })
  .superRefine((values, ctx) => {
    if (values.compare_at_price !== null && values.compare_at_price <= values.price) {
      ctx.addIssue({
        code: 'custom',
        path: ['compare_at_price'],
        message: 'products.validation.compareAtPrice',
      })
    }
  })

/** What the form fields hold (strings). */
export type ProductFormInput = z.input<typeof productSchema>
/** What the schema produces (numbers, nulls). */
export type ProductFormValues = z.output<typeof productSchema>

export const EMPTY_PRODUCT_FORM: ProductFormInput = {
  name_en: '',
  name_ar: '',
  sku: '',
  category_id: '',
  price: '',
  compare_at_price: '',
  stock: '0',
  low_stock_threshold: '5',
  size_ml: '',
  description_en: '',
  description_ar: '',
  is_active: true,
  image: { url: null, file: null, preview: null },
}

/** List filters, as stored in the URL. */
export const PRODUCT_STATUS_FILTERS = ['active', 'inactive'] as const
export const PRODUCT_STOCK_FILTERS = ['low', 'out'] as const
export const PRODUCT_SORT_COLUMNS = ['name', 'price', 'stock', 'updated_at'] as const

export type ProductStatusFilter = (typeof PRODUCT_STATUS_FILTERS)[number]
export type ProductStockFilter = (typeof PRODUCT_STOCK_FILTERS)[number]
export type ProductSortColumn = (typeof PRODUCT_SORT_COLUMNS)[number]

export type StockLevel = 'in' | 'low' | 'out'

interface ProductFormSource {
  name_en: string
  name_ar: string
  sku: string
  category_id: string
  price: number
  compare_at_price: number | null
  stock: number
  low_stock_threshold: number
  size_ml: number | null
  description_en: string | null
  description_ar: string | null
  is_active: boolean
  image_url: string | null
}

const toInput = (value: number | null) => (value === null ? '' : String(value))

/** A saved product → form field values (strings), for editing. */
export function productToFormInput(product: ProductFormSource): ProductFormInput {
  return {
    name_en: product.name_en,
    name_ar: product.name_ar,
    sku: product.sku,
    category_id: product.category_id,
    price: toInput(product.price),
    compare_at_price: toInput(product.compare_at_price),
    stock: toInput(product.stock),
    low_stock_threshold: toInput(product.low_stock_threshold),
    size_ml: toInput(product.size_ml),
    description_en: product.description_en ?? '',
    description_ar: product.description_ar ?? '',
    is_active: product.is_active,
    image: { url: product.image_url, file: null, preview: null },
  }
}
