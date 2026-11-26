import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'

import { useUrlState } from './use-url-state'

function setup(initialUrl: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initialUrl]}>{children}</MemoryRouter>
  )
  return renderHook(
    () => {
      const [state, setState] = useUrlState({ q: '', page: 1, sort: '' })
      return { state, setState, search: useLocation().search }
    },
    { wrapper },
  )
}

describe('useUrlState', () => {
  it('reads and parses params, falling back to defaults', () => {
    const { result } = setup('/products?q=oud&page=3&page_size=x')
    expect(result.current.state).toEqual({ q: 'oud', page: 3, sort: '' })
  })

  it('ignores invalid numbers', () => {
    const { result } = setup('/products?page=abc')
    expect(result.current.state.page).toBe(1)
  })

  it('resets the page when another key changes and drops defaults from the URL', () => {
    const { result } = setup('/products?page=4')
    act(() => result.current.setState({ q: 'amber' }))
    expect(result.current.search).toBe('?q=amber')

    act(() => result.current.setState({ page: 2 }))
    expect(result.current.search).toBe('?q=amber&page=2')

    act(() => result.current.setState({ q: '' }))
    expect(result.current.search).toBe('')
  })
})
