import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

export type UrlStateValue = string | number

type UrlState = Record<string, UrlStateValue>

function parseValue(raw: string | null, fallback: UrlStateValue): UrlStateValue {
  if (raw === null || raw === '') return fallback
  if (typeof fallback === 'number') {
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : fallback
  }
  return raw
}

/**
 * List state (search, filters, sort, page) stored in the URL so it survives
 * reloads and can be shared. The type of each default decides how its param is
 * parsed. Values equal to their default are removed to keep URLs short.
 *
 * Changing any key other than `page` resets `page` to its default, so a new
 * filter never lands you on an empty page 7.
 */
export function useUrlState<T extends UrlState>(defaults: T) {
  const [searchParams, setSearchParams] = useSearchParams()
  // Defaults are usually an inline literal; key on their content, not identity.
  const defaultsKey = JSON.stringify(defaults)

  const state = useMemo(() => {
    const parsedDefaults = JSON.parse(defaultsKey) as T
    const result: UrlState = {}
    for (const [key, fallback] of Object.entries(parsedDefaults)) {
      result[key] = parseValue(searchParams.get(key), fallback)
    }
    return result as T
  }, [searchParams, defaultsKey])

  const setState = useCallback(
    (patch: Partial<T>) => {
      const parsedDefaults = JSON.parse(defaultsKey) as T
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          const entries = Object.entries(patch)
          const resetsPage = 'page' in parsedDefaults && !('page' in patch) && entries.length > 0
          if (resetsPage) next.delete('page')

          for (const [key, value] of entries) {
            if (value === undefined || value === '' || value === parsedDefaults[key]) {
              next.delete(key)
            } else {
              next.set(key, String(value))
            }
          }
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams, defaultsKey],
  )

  return [state, setState] as const
}
