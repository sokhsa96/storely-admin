import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

/**
 * Focuses the returned element (give it `tabIndex={-1}`) after in-app
 * navigation. Only path changes count, not filters in the query string, and
 * not the first render. Without it, focus stays on the clicked link or falls
 * to <body>, and screen-reader users get no sign that the page changed.
 */
export function useFocusOnNavigate<T extends HTMLElement>() {
  const { pathname } = useLocation()
  const ref = useRef<T>(null)
  const previous = useRef(pathname)

  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    ref.current?.focus({ preventScroll: true })
  }, [pathname])

  return ref
}
