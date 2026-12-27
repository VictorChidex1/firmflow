import { Link } from 'react-router-dom'

import { useAuth } from '@/lib/auth/authContext'

import { PageContainer } from '../shared/PageContainer'
import { PUBLIC_FOOTER_GROUPS } from './publicNav'

/** Evaluated once at module scope so the component render stays pure. */
const COPYRIGHT_YEAR = new Date().getFullYear()

const footerLinkClass =
  'rounded-sm text-sm text-text-secondary transition-colors hover:text-brand-blue focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'

/**
 * Shared public footer. Contains only verified facts — no invented address,
 * phone number, support email or social profiles.
 */
export function PublicFooter() {
  const { status: authStatus, user, signOut } = useAuth()
  const authLoading = authStatus === 'loading'
  const signedIn = authStatus === 'ready' && Boolean(user)
  const destination = user?.portalClient
    ? { label: 'Open Client Portal', to: '/client' }
    : { label: 'Open Dashboard', to: '/app' }

  return (
    <footer className="border-t border-border bg-surface-default">
      <PageContainer className="py-12 sm:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))]">
          <div className="space-y-4">
            <Link
              to="/"
              className="inline-flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <img
                src="/images/firmflow-logo-trimmed.png"
                alt="FirmFlow"
                width={1665}
                height={357}
                className="h-8 w-auto"
              />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-text-secondary">
              Operations software for accounting and bookkeeping firms — connecting leads, client
              onboarding, documents and daily operations in one workspace.
            </p>
          </div>

          {PUBLIC_FOOTER_GROUPS.map((group) => {
            const isAccountGroup = group.title === 'Account'
            return (
              <nav key={group.title} aria-label={`${group.title} links`} className="space-y-3">
                <p className="text-xs font-semibold tracking-wider text-text-muted uppercase">
                  {group.title}
                </p>
                {isAccountGroup && authLoading ? (
                  <p className="text-sm text-text-muted">Checking account…</p>
                ) : (
                  <ul className="space-y-2">
                    {isAccountGroup && signedIn ? (
                      <>
                        <li>
                          <Link to={destination.to} className={footerLinkClass}>
                            {destination.label}
                          </Link>
                        </li>
                        <li>
                          <button
                            type="button"
                            onClick={() => void signOut()}
                            className={`${footerLinkClass} text-left`}
                          >
                            Sign out
                          </button>
                        </li>
                      </>
                    ) : (
                      group.links.map((link) => (
                        <li key={link.to}>
                          <Link to={link.to} className={footerLinkClass}>
                            {link.label}
                          </Link>
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </nav>
            )
          })}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs leading-relaxed text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {COPYRIGHT_YEAR} CV Digitals. FirmFlow is a product of CV Digitals.</p>
          <p>
            FirmFlow organizes firm operations; it does not provide accounting, tax or legal advice.
          </p>
        </div>
      </PageContainer>
    </footer>
  )
}
