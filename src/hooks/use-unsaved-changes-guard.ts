import { useCallback, useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

/**
 * Warns before leaving a page with unsaved changes: an in-app dialog for
 * router navigation (via `useBlocker`) and the browser's own prompt for
 * reloads / closing the tab (`beforeunload`).
 *
 * Call `allowNavigation()` right before navigating away after a successful
 * save, since the form may still report itself dirty at that moment. It only
 * lets the next navigation through.
 */
export function useUnsavedChangesGuard(when: boolean) {
  const bypass = useRef(false)

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (bypass.current) {
      bypass.current = false // one-shot: only the navigation right after a save
      return false
    }
    return when && currentLocation.pathname !== nextLocation.pathname
  })

  useEffect(() => {
    if (!when) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [when])

  const allowNavigation = useCallback(() => {
    bypass.current = true
  }, [])

  return { blocker, allowNavigation }
}
