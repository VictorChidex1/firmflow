import { useEffect } from 'react'

/** Homepage metadata — keep in sync with the static tags in index.html. */
export const HOME_TITLE = 'FirmFlow — Operations software for accounting firms'
export const HOME_DESCRIPTION =
  'FirmFlow brings leads, client onboarding, documents and daily operations together in one connected workspace for accounting and bookkeeping firms.'

/** Sets the document title for client-side navigations (no SSR/prerender yet). */
export function usePageTitle(title: string = HOME_TITLE): void {
  useEffect(() => {
    document.title = title
  }, [title])
}

/**
 * Sets the document title and meta description for a route, restoring the
 * previous values when the page unmounts (so subsequent routes fall back to
 * the homepage defaults in index.html).
 */
export function usePageMeta({ title, description }: { title: string; description: string }): void {
  useEffect(() => {
    const previousTitle = document.title
    let meta = document.querySelector('meta[name="description"]')
    const previousDescription = meta?.getAttribute('content') ?? null
    const createdMeta = meta === null

    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'description')
      document.head.appendChild(meta)
    }

    document.title = title
    meta.setAttribute('content', description)

    return () => {
      document.title = previousTitle
      if (!meta) return
      if (createdMeta) {
        meta.remove()
      } else if (previousDescription !== null) {
        meta.setAttribute('content', previousDescription)
      }
    }
  }, [title, description])
}
