import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useDebounce } from './use-debounce'

describe('useDebounce', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('only updates after the value stops changing for the delay', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 300), {
      initialProps: { value: 'r' },
    })

    rerender({ value: 'ro' })
    act(() => vi.advanceTimersByTime(200))
    rerender({ value: 'ros' })
    act(() => vi.advanceTimersByTime(200))
    expect(result.current).toBe('r')

    act(() => vi.advanceTimersByTime(100))
    expect(result.current).toBe('ros')
  })
})
