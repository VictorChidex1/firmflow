import { ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'

const SCROLL_THRESHOLD = 400

/**
 * Reusable floating scroll-to-top button for public and workspace layouts.
 * Hidden at the top of the page, accessible by keyboard, and respects the
 * user's reduced-motion preference.
 */
export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const updateVisibility = () => setVisible(window.scrollY > SCROLL_THRESHOLD)
    updateVisibility()
    window.addEventListener('scroll', updateVisibility, { passive: true })
    return () => window.removeEventListener('scroll', updateVisibility)
  }, [])

  if (!visible) return null

  function scrollToTop() {
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll to top"
      title="Scroll to top"
      className="fixed right-5 bottom-5 z-50 inline-flex size-11 items-center justify-center rounded-full border border-border bg-surface-default text-brand-navy shadow-lg shadow-brand-navy/10 transition-colors hover:border-brand-blue hover:bg-brand-blue hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:right-6 sm:bottom-6"
    >
      <ArrowUp className="size-5" aria-hidden="true" />
    </button>
  )
}
