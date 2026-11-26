import { Component, type ErrorInfo, type ReactNode } from 'react'
import { isRouteErrorResponse, useRouteError } from 'react-router'

import { CrashPage } from './pages/crash-page'
import { NotFoundPage } from './pages/not-found-page'

/**
 * Top-level boundary for errors thrown outside the router (e.g. in providers).
 * React still requires a class component for error boundaries.
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  override state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled error', error, info.componentStack)
  }

  override render() {
    return this.state.hasError ? <CrashPage /> : this.props.children
  }
}

/** Router `errorElement`: 404 responses get the not-found page, everything else the crash page. */
export function RouteErrorPage() {
  const error = useRouteError()

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <main className="flex min-h-svh">
        <NotFoundPage />
      </main>
    )
  }

  console.error('Route error', error)
  return <CrashPage />
}
