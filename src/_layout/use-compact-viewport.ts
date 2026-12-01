import { useEffect, useState } from 'react'

export const COMPACT_VIEWPORT_QUERY = '(max-width: 980px)'

export function matchesCompactViewport() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(COMPACT_VIEWPORT_QUERY).matches
  )
}

export function useCompactViewport() {
  const [isCompactViewport, setIsCompactViewport] = useState(
    matchesCompactViewport,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }

    const mediaQuery = window.matchMedia(COMPACT_VIEWPORT_QUERY)
    const updateViewport = () => setIsCompactViewport(mediaQuery.matches)
    updateViewport()
    mediaQuery.addEventListener?.('change', updateViewport)

    return () => mediaQuery.removeEventListener?.('change', updateViewport)
  }, [])

  return isCompactViewport
}
