import { useMatches } from 'react-router'

import type { RouteHandle } from '@/app/router'

function getCrumb(handle: unknown): string | undefined {
  if (typeof handle === 'object' && handle !== null && 'crumb' in handle) {
    const { crumb } = handle as RouteHandle
    return crumb
  }
  return undefined
}

/** Built from the `handle.crumb` (an i18n key) of each matched route; the last one is the current page. */
export function useBreadcrumbs() {
  const matches = useMatches()
  return matches.flatMap((match) => {
    const crumb = getCrumb(match.handle)
    return crumb ? [{ id: match.id, path: match.pathname, label: crumb }] : []
  })
}
