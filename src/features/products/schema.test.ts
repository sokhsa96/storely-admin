import { describe, expect, it } from 'vitest'

import {
  EMPTY_PRODUCT_FORM,
  productSchema,
  productToFormInput,
  validateImageFile,
  type ProductFormInput,
} from './schema'

const valid: ProductFormInput = {
  ...EMPTY_PRODUCT_FORM,
  name_en: '  Royal Oud ',
  name_ar: 'عود ملكي',
  sku: 'str-oud-099',
  category_id: 'cat-oud',
  price: '450',
  stock: '10',
  size_ml: '100',
}

function issuesFor(input: ProductFormInput) {
  const result = productSchema.safeParse(input)
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]))
}

describe('productSchema', () => {
  it('accepts valid data and converts it for the database', () => {
    const result = productSchema.parse(valid)
    expect(result).toMatchObject({
      name_en: 'Royal Oud',
      sku: 'STR-OUD-099',
      price: 450,
      compare_at_price: null,
      stock: 10,
      low_stock_threshold: 5,
      size_ml: 100,
      description_en: null,
      is_active: true,
    })
  })

  it('requires the mandatory fields', () => {
    expect(issuesFor(EMPTY_PRODUCT_FORM)).toMatchObject({
      name_en: 'validation.required',
      name_ar: 'validation.required',
      sku: 'validation.required',
      category_id: 'validation.required',
      price: 'validation.required',
    })
  })

  it.each(['450', '449.99', '100'])(
    'rejects a compare-at price of %s (not above the price)',
    (value) => {
      expect(issuesFor({ ...valid, compare_at_price: value })).toEqual({
        compare_at_price: 'products.validation.compareAtPrice',
      })
    },
  )

  it('accepts a compare-at price above the price', () => {
    expect(productSchema.parse({ ...valid, compare_at_price: '500' }).compare_at_price).toBe(500)
  })

  it('rejects negative or fractional stock', () => {
    expect(issuesFor({ ...valid, stock: '-1' })).toEqual({ stock: 'validation.wholeNumber' })
    expect(issuesFor({ ...valid, stock: '2.5' })).toEqual({ stock: 'validation.wholeNumber' })
  })

  it('rejects malformed money and SKUs', () => {
    expect(issuesFor({ ...valid, price: '12.345' })).toEqual({ price: 'validation.money' })
    expect(issuesFor({ ...valid, price: 'abc' })).toEqual({ price: 'validation.money' })
    expect(issuesFor({ ...valid, sku: 'STR OUD' })).toEqual({
      sku: 'products.validation.skuFormat',
    })
  })

  it('round-trips a saved product into form values', () => {
    const input = productToFormInput({
      ...productSchema.parse(valid),
      image_url: 'https://example.com/a.png',
    })
    expect(input.price).toBe('450')
    expect(input.compare_at_price).toBe('')
    expect(input.image).toEqual({ url: 'https://example.com/a.png', file: null, preview: null })
    expect(productSchema.safeParse(input).success).toBe(true)
  })
})

describe('validateImageFile', () => {
  it('accepts JPG, PNG and WebP up to 2 MB', () => {
    expect(validateImageFile(new File(['x'], 'a.webp', { type: 'image/webp' }))).toBeNull()
  })

  it('rejects other types and large files', () => {
    expect(validateImageFile(new File(['x'], 'a.gif', { type: 'image/gif' }))).toBe(
      'products.validation.imageType',
    )
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'a.png', { type: 'image/png' })
    expect(validateImageFile(big)).toBe('products.validation.imageSize')
  })
})
