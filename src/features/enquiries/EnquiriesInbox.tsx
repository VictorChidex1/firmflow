import { CONTACT_ENQUIRY_TYPE_LABELS, type ContactEnquiryType } from '@firmflow/shared'
import { Inbox, Mail, RefreshCw } from 'lucide-react'
import { useState } from 'react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { RefreshErrorNotice } from '@/components/feedback/RefreshErrorNotice'
import { PermissionState } from '@/components/feedback/PermissionState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuth } from '@/lib/auth/authContext'
import { queryKeys } from '@/lib/data/queryKeys'
import { setQueryData } from '@/lib/data/queryCache'
import { useCachedQuery } from '@/lib/data/useCachedQuery'
import { cn } from '@/lib/utils'

import {
  getEnquiryErrorKind,
  listContactEnquiries,
  type ContactEnquiryItem,
  type ContactEnquiryPage,
} from './enquiriesService'

const PAGE_SIZE = 25
const FIRST_PAGE_ERROR = 'Could not load contact enquiries. Check your connection and try again.'

function formatReceived(iso: string | null): string {
  if (!iso) return 'Received recently'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Received recently'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    date,
  )
}

function typeLabel(value: string): string {
  return CONTACT_ENQUIRY_TYPE_LABELS[value as ContactEnquiryType] ?? 'General enquiry'
}

type PageStatus = 'loading' | 'ready' | 'error' | 'permission'

interface EnquiriesInboxProps {
  /** Show the Refresh action above the list when loaded (default true). */
  showRefresh?: boolean
  className?: string
}

/**
 * Shared platform-admin contact inbox used by Overview and `/app/enquiries`.
 * Auth + admin authorization are enforced server-side by `listContactEnquiries`
 * and Firestore rules deny all direct client access to the collections.
 */
export function EnquiriesInbox({ showRefresh = true, className }: EnquiriesInboxProps) {
  const { user, signOut } = useAuth()
  const enquiryKey = user?.uid ? queryKeys.enquiries(user.uid) : null

  const enquiriesQuery = useCachedQuery<ContactEnquiryPage>(
    enquiryKey,
    () => listContactEnquiries({ limit: PAGE_SIZE }),
    { enabled: Boolean(user?.uid) },
  )

  const [permissionOverride, setPermissionOverride] = useState(false)
  const [inlineError, setInlineError] = useState<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [selected, setSelected] = useState<ContactEnquiryItem | null>(null)

  const data = enquiriesQuery.data ?? null
  const items = data?.items ?? []
  const nextCursor = data?.nextCursor ?? null
  const errorKind = enquiriesQuery.error ? getEnquiryErrorKind(enquiriesQuery.error) : null
  const isPermission =
    permissionOverride || errorKind === 'permission-denied' || errorKind === 'unauthenticated'
  const status: PageStatus = isPermission
    ? 'permission'
    : data
      ? 'ready'
      : errorKind
        ? 'error'
        : 'loading'
  const errorMessage = status === 'error' ? FIRST_PAGE_ERROR : null

  function refresh() {
    setPermissionOverride(false)
    setInlineError(null)
    void enquiriesQuery.refetch({ force: true })
  }

  async function loadMore() {
    if (!nextCursor || loadingMore || !enquiryKey) return
    const pageKey = enquiryKey
    setLoadingMore(true)
    setInlineError(null)
    try {
      const page = await listContactEnquiries({ limit: PAGE_SIZE, cursor: nextCursor })
      setQueryData<ContactEnquiryPage>(pageKey, (previous) =>
        previous
          ? { items: [...previous.items, ...page.items], nextCursor: page.nextCursor }
          : page,
      )
    } catch (error) {
      const kind = getEnquiryErrorKind(error)
      if (kind === 'permission-denied' || kind === 'unauthenticated') {
        setPermissionOverride(true)
      } else {
        setInlineError('Could not load more enquiries. Please try again.')
      }
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className={cn('space-y-4', className)}>
      {showRefresh && status === 'ready' ? (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      ) : null}

      {status === 'ready' && enquiriesQuery.error ? <RefreshErrorNotice onRetry={refresh} /> : null}

      {status === 'loading' ? <LoadingState label="Loading contact enquiries…" /> : null}

      {status === 'permission' ? (
        <PermissionState
          title="You don't have access to contact enquiries"
          description="This inbox is limited to platform administrators. If you think this is a mistake, contact the product owner."
          action={
            <Button variant="outline" size="sm" onClick={() => void signOut()}>
              Sign out
            </Button>
          }
        />
      ) : null}

      {status === 'error' ? (
        <ErrorState
          description={errorMessage ?? 'Could not load contact enquiries.'}
          onRetry={refresh}
        />
      ) : null}

      {status === 'ready' && items.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={Inbox}
              title="No contact enquiries yet"
              description="Messages sent through the public contact form will appear here."
            />
          </CardContent>
        </Card>
      ) : null}

      {status === 'ready' && items.length > 0 ? (
        <Card>
          <CardContent className="px-0">
            {inlineError ? (
              <p role="alert" className="px-6 pb-3 text-sm font-medium text-state-danger">
                {inlineError}
              </p>
            ) : null}
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-brand-navy">{item.name}</p>
                      {item.firmName ? (
                        <span className="text-xs text-text-muted">· {item.firmName}</span>
                      ) : null}
                      <StatusBadge label={typeLabel(item.enquiryType)} tone="info" />
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                      <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                      <a
                        href={`mailto:${item.workEmail}`}
                        className="rounded-sm hover:text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {item.workEmail}
                      </a>
                    </p>
                    <p className="line-clamp-2 text-sm leading-relaxed whitespace-pre-line text-text-secondary">
                      {item.message}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-row items-center gap-3 sm:flex-col sm:items-end">
                    <p className="text-xs whitespace-nowrap text-text-muted tabular-nums">
                      {formatReceived(item.createdAt)}
                    </p>
                    <Button variant="outline" size="sm" onClick={() => setSelected(item)}>
                      View message
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            {nextCursor ? (
              <div className="flex justify-center border-t border-border px-6 py-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                >
                  {loadingMore ? 'Loading…' : 'Load more'}
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => (!open ? setSelected(null) : undefined)}
      >
        <DialogContent className="sm:max-w-xl">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>{selected.name}</DialogTitle>
                <DialogDescription>
                  {selected.firmName ? `${selected.firmName} · ` : ''}
                  {typeLabel(selected.enquiryType)}
                </DialogDescription>
              </DialogHeader>
              <dl className="grid gap-3 text-sm">
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-text-muted">Email:</dt>
                  <dd>
                    <a
                      href={`mailto:${selected.workEmail}`}
                      className="font-medium text-brand-blue underline underline-offset-4 hover:no-underline"
                    >
                      {selected.workEmail}
                    </a>
                  </dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-text-muted">Received:</dt>
                  <dd className="text-text-primary">{formatReceived(selected.createdAt)}</dd>
                </div>
                {selected.websiteUrl ? (
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-text-muted">Website:</dt>
                    <dd className="min-w-0 break-all">
                      <a
                        href={selected.websiteUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="font-medium text-brand-blue underline underline-offset-4 hover:no-underline"
                      >
                        {selected.websiteUrl}
                      </a>
                    </dd>
                  </div>
                ) : null}
                <div className="space-y-1.5">
                  <dt className="text-text-muted">Message:</dt>
                  <dd>
                    <p className="rounded-lg border border-border bg-surface-canvas p-4 text-sm leading-relaxed whitespace-pre-line text-text-primary">
                      {selected.message}
                    </p>
                  </dd>
                </div>
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
