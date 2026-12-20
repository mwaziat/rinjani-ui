import { useCallback, useSyncExternalStore } from 'react'

export const MEDIA_QUERIES = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
  compact: '(max-width: 1023px)',
  sm: '(min-width: 640px)',
  md: '(min-width: 768px)',
  lg: '(min-width: 1024px)',
  xl: '(min-width: 1280px)',
  '2xl': '(min-width: 1536px)',
} as const

export type MediaQueryKey = keyof typeof MEDIA_QUERIES

/**
 * Subscribes to a CSS media query or predefined device breakpoint key in an SSR-safe way.
 */
export function useMediaQuery(query: MediaQueryKey | (string & {})): boolean {
  const resolvedQuery = query in MEDIA_QUERIES
    ? MEDIA_QUERIES[query as MediaQueryKey]
    : query

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mediaQuery = window.matchMedia(resolvedQuery)
      mediaQuery.addEventListener('change', onStoreChange)
      return () => mediaQuery.removeEventListener('change', onStoreChange)
    },
    [resolvedQuery],
  )

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(resolvedQuery).matches,
    () => false,
  )
}
