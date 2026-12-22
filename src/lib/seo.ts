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
