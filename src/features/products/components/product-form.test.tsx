import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { Category } from '@/features/categories/api'
import * as productsApi from '@/features/products/api'
import { AppError } from '@/lib/errors'
import { renderWithProviders } from '@/test/utils'

import { ProductForm } from './product-form'

vi.mock('@/features/products/api', () => ({ saveProduct: vi.fn() }))

const categories: Category[] = [
  { id: 'cat-floral', name_en: 'Floral', name_ar: 'زهري', slug: 'floral' },
  { id: 'cat-oud', name_en: 'Oud', name_ar: 'عود', slug: 'oud' },
]

function renderForm() {
  const onSaved = vi.fn()
  const utils = renderWithProviders(<ProductForm categories={categories} onSaved={onSaved} />)
  return { ...utils, onSaved }
}

async function fillRequired(user: ReturnType<typeof renderForm>['user']) {
  await user.type(screen.getByLabelText(/Name \(English\)/), 'Royal Oud')
  await user.type(screen.getByLabelText(/Name \(Arabic\)/), 'عود ملكي')
  await user.type(screen.getByLabelText(/^SKU/), 'str-oud-099')
  await user.type(screen.getByLabelText(/^Price/), '450')
  await user.clear(screen.getByLabelText(/^Stock/))
  await user.type(screen.getByLabelText(/^Stock/), '10')
  await user.type(screen.getByLabelText(/Size/), '100')
  await user.click(screen.getByRole('combobox', { name: /Category/ }))
  await user.click(await screen.findByRole('option', { name: 'Oud' }))
}

describe('ProductForm', () => {
  it('shows translated errors for required fields and does not save', async () => {
    const { user } = renderForm()

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findAllByText('This field is required.')).toHaveLength(5)
    expect(screen.getByLabelText(/Name \(English\)/)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText(/Name \(English\)/)).toHaveFocus()
    expect(productsApi.saveProduct).not.toHaveBeenCalled()
  })

  it('links each error to its input with aria-describedby', async () => {
    const { user } = renderForm()
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const sku = screen.getByLabelText(/^SKU/)
    expect(sku).toHaveAccessibleDescription(/This field is required\./)
  })

  it('saves the converted values', async () => {
    vi.mocked(productsApi.saveProduct).mockImplementation(({ values }) =>
      Promise.resolve({
        ...values,
        image_url: null,
        id: 'new-id',
        created_at: '',
        updated_at: '',
        stock_level: 'in',
      }),
    )
    const { user, onSaved } = renderForm()

    await fillRequired(user)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Product created.')).toBeInTheDocument()
    expect(vi.mocked(productsApi.saveProduct).mock.calls[0]?.[0]).toEqual({
      id: undefined,
      previousImageUrl: null,
      values: {
        name_en: 'Royal Oud',
        name_ar: 'عود ملكي',
        sku: 'STR-OUD-099',
        category_id: 'cat-oud',
        price: 450,
        compare_at_price: null,
        stock: 10,
        low_stock_threshold: 5,
        size_ml: 100,
        description_en: null,
        description_ar: null,
        is_active: true,
        image: { url: null, file: null, preview: null },
      },
    })
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'new-id' }))
  })

  it('shows a duplicate SKU as an error on the SKU field', async () => {
    vi.mocked(productsApi.saveProduct).mockRejectedValue(
      new AppError('conflict', 'products.validation.skuTaken'),
    )
    const { user } = renderForm()

    await fillRequired(user)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Another product already uses this SKU.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^SKU/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('previews a picked image and rejects files over 2 MB', async () => {
    const { user, container } = renderForm()
    const input = container.querySelector<HTMLInputElement>('input[type=file]')
    if (!input) throw new Error('file input missing')

    const big = new File([new Uint8Array(3 * 1024 * 1024)], 'big.png', { type: 'image/png' })
    await user.upload(input, big)
    expect(await screen.findByText('The image must be 2 MB or smaller.')).toBeInTheDocument()

    await user.upload(input, new File(['png'], 'ok.png', { type: 'image/png' }))
    expect(await screen.findByRole('img', { name: 'Product image preview' })).toBeInTheDocument()
    expect(screen.queryByText('The image must be 2 MB or smaller.')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove image' })).toBeInTheDocument()
  })

  it('asks before leaving with unsaved changes', async () => {
    const { user, router } = renderForm()

    await user.type(screen.getByLabelText(/Name \(English\)/), 'Draft')
    await user.click(screen.getByRole('link', { name: 'Cancel' }))

    const dialog = await screen.findByRole('alertdialog', { name: 'Discard unsaved changes?' })
    expect(router.state.location.pathname).toBe('/')

    await user.click(within(dialog).getByRole('button', { name: 'Discard and leave' }))
    expect(router.state.location.pathname).toBe('/products')
  })
})
