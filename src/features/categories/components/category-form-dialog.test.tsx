import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import * as categoriesApi from '@/features/categories/api'
import { AppError } from '@/lib/errors'
import { renderWithProviders } from '@/test/utils'

import { CategoryFormDialog } from './category-form-dialog'

vi.mock('@/features/categories/api', () => ({
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
}))

describe('CategoryFormDialog', () => {
  it('generates the slug from the English name and creates the category', async () => {
    vi.mocked(categoriesApi.createCategory).mockResolvedValue({
      id: 'c1',
      name_en: 'Rare Woods',
      name_ar: 'أخشاب نادرة',
      slug: 'rare-woods',
    })
    const onOpenChange = vi.fn()
    const { user } = renderWithProviders(<CategoryFormDialog open onOpenChange={onOpenChange} />)

    await user.type(screen.getByLabelText(/Name \(English\)/), 'Rare Woods')
    await user.type(screen.getByLabelText(/Name \(Arabic\)/), 'أخشاب نادرة')
    expect(screen.getByLabelText(/^Slug/)).toHaveValue('rare-woods')

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(vi.mocked(categoriesApi.createCategory).mock.calls[0]?.[0]).toEqual({
      name_en: 'Rare Woods',
      name_ar: 'أخشاب نادرة',
      slug: 'rare-woods',
    })
    expect(await screen.findByText('Category created.')).toBeInTheDocument()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('stops auto-filling once the slug is edited by hand', async () => {
    const { user } = renderWithProviders(<CategoryFormDialog open onOpenChange={vi.fn()} />)

    await user.type(screen.getByLabelText(/^Slug/), 'custom')
    await user.type(screen.getByLabelText(/Name \(English\)/), 'Musk')

    expect(screen.getByLabelText(/^Slug/)).toHaveValue('custom')
  })

  it('keeps an existing slug when editing and shows a taken slug on the field', async () => {
    vi.mocked(categoriesApi.updateCategory).mockRejectedValue(
      new AppError('conflict', 'errors.conflict'),
    )
    const { user } = renderWithProviders(
      <CategoryFormDialog
        open
        onOpenChange={vi.fn()}
        category={{ id: 'c1', name_en: 'Oud', name_ar: 'عود', slug: 'oud' }}
      />,
    )

    await user.type(screen.getByLabelText(/Name \(English\)/), ' Classics')
    expect(screen.getByLabelText(/^Slug/)).toHaveValue('oud')

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Another category already uses this slug.')).toBeInTheDocument()
  })
})
