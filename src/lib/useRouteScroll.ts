import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const PAGE_TOP_SCROLL: ScrollToOptions = { top: 0, left: 0, behavior: 'instant' }
const ANCHOR_SCROLL: ScrollIntoViewOptions = { block: 'start', behavior: 'instant' }

function scrollToPageTop(): void {
  window.scrollTo(PAGE_TOP_SCROLL)
}

function findHashTarget(hash: string): HTMLElement | null {
  let id = hash.slice(1)
  try {
    id = decodeURIComponent(id)
  } catch {
    // Keep the raw fragment when it is not valid percent-encoding.
  }
  return id ? document.getElementById(id) : null
}

/**
 * Route-level scroll management shared by PublicLayout and AppShell:
 * - Push/replace navigation to another page starts at the top of that page.
 * - URLs with a fragment still land on the matching section (e.g. the About
 *   page's link to /product#client-portal).
 * - Browser back/forward (POP) leaves scroll restoration to the browser, except
 *   that fragment destinations are resolved when the target exists.
 */
export function useRouteScroll(): void {
  const { key, pathname, hash } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    const isPop = navigationType === 'POP'

    if (hash) {
      const frame = window.requestAnimationFrame(() => {
        const target = findHashTarget(hash)
        if (target) {
          target.scrollIntoView(ANCHOR_SCROLL)
        } else if (!isPop) {
          scrollToPageTop()
        }
      })
      return () => window.cancelAnimationFrame(frame)
    }

    if (!isPop) {
      scrollToPageTop()
    }
  }, [key, pathname, hash, navigationType])
}
