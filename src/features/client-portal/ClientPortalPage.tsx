import { PORTAL_ALLOWED_MIME_TYPES, PORTAL_MAX_UPLOAD_BYTES } from '@firmflow/shared'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileText,
  FolderOpen,
  Globe,
  Home,
  LogOut,
  RefreshCw,
  Upload,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { RefreshErrorNotice } from '@/components/feedback/RefreshErrorNotice'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/lib/auth/authContext'
import { queryKeys } from '@/lib/data/queryKeys'
import { useCachedQuery } from '@/lib/data/useCachedQuery'
import { usePageTitle } from '@/lib/seo'
import { workspaceErrorMessage } from '@/lib/workspace/workspaceService'

import { formatDateInZone, formatDateTimeInZone } from '@/features/leads/leadFormat'

import {
  downloadPortalFile,
  getClientPortalContext,
  prepareClientPortalUpload,
  submitClientPortalDocument,
  submitClientPortalStep,
  triggerBlobDownload,
  uploadPortalFile,
  type ClientPortalContext,
  type PortalDocumentRequest,
  type PortalStep,
  type PortalSubmission,
} from './portalService'

type PortalTab = 'home' | 'onboarding' | 'requests' | 'documents'

const STEP_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  not_started: { label: 'Not started', tone: 'neutral' },
  in_progress: { label: 'In progress', tone: 'info' },
  action_needed: { label: 'Action needed', tone: 'warning' },
  submitted: { label: 'Submitted', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
}

const REQUEST_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  requested: { label: 'Requested', tone: 'info' },
  submitted: { label: 'Submitted', tone: 'info' },
  needs_attention: { label: 'Needs attention', tone: 'danger' },
  accepted: { label: 'Accepted', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function errorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code: unknown }).code)
  }
  return ''
}

function PortalShell({ context, children }: { context: ClientPortalContext; children: ReactNode }) {
  const { user, signOut } = useAuth()
  return (
    <div className="flex min-h-svh flex-col bg-surface-canvas">
      <header className="sticky top-0 z-30 border-b border-border bg-surface-default/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to="/client"
            className="inline-flex min-w-0 items-center gap-2.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <img
              src="/images/firmflow-logo-trimmed.png"
              alt="FirmFlow"
              width={1665}
              height={357}
              className="h-7 w-auto"
            />
            <span className="hidden rounded-full border border-brand-blue-border bg-brand-blue-tint px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-brand-blue uppercase sm:inline">
              Client Portal
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden max-w-[14rem] truncate rounded-full border border-border bg-surface-canvas px-2.5 py-1 text-xs font-medium text-text-secondary md:inline">
              {context.firm.displayName}
            </span>
            <span className="hidden max-w-[12rem] truncate text-xs text-text-muted sm:inline">
              {user?.email}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void signOut()}
              aria-label="Sign out of Client Portal"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-text-muted sm:px-6">
        <span>{context.firm.displayName} · FirmFlow Client Portal</span>
        <Link to="/" className="font-medium text-text-secondary hover:text-brand-blue">
          Back to homepage
        </Link>
      </footer>
    </div>
  )
}

function PortalAccessDenied() {
  const { user, signOut } = useAuth()
  return (
    <div className="flex min-h-svh items-center justify-center bg-surface-canvas px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface-default p-6 shadow-sm sm:p-8">
        <div className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
          <Globe className="size-3.5" aria-hidden="true" />
          FirmFlow Client Portal
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
          No Client Portal access found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-text-secondary">
          Your account ({user?.email ?? 'signed in'}) does not have an active Client Portal
          invitation. Ask your accounting firm to invite this email address, then accept the
          invitation link.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button type="button" onClick={() => void signOut()} className="sm:flex-1">
            Sign out
          </Button>
          <Button asChild variant="outline" className="sm:flex-1">
            <Link to="/">Back to homepage</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

export function ClientPortalPage() {
  usePageTitle('Client Portal — FirmFlow')
  const { user } = useAuth()
  const portalKey = user?.uid ? queryKeys.portalContext(user.uid) : null
  const query = useCachedQuery<ClientPortalContext>(portalKey, () => getClientPortalContext(), {
    enabled: Boolean(user?.uid),
  })
  const [tab, setTab] = useState<PortalTab>('home')
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [stepDrafts, setStepDrafts] = useState<Record<string, string>>({})
  const [busyStep, setBusyStep] = useState<string | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File | null>>({})
  const [uploadingRequest, setUploadingRequest] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  if (query.error && !query.data && errorCode(query.error) === 'functions/permission-denied') {
    return <PortalAccessDenied />
  }

  if (!query.data) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-surface-canvas px-4">
        {query.error ? (
          <div className="w-full max-w-md space-y-4">
            <ErrorState
              description={workspaceErrorMessage(
                query.error,
                'Could not load your Client Portal. Please try again.',
              )}
              onRetry={() => void query.refetch({ force: true })}
            />
            <Button asChild variant="outline" className="w-full">
              <Link to="/">Back to homepage</Link>
            </Button>
          </div>
        ) : (
          <LoadingState label="Loading your Client Portal…" />
        )}
      </div>
    )
  }

  const context = query.data
  const onboarding = context.onboarding
  const visibleSteps = onboarding?.steps ?? []
  const pendingRequests = context.requests.filter((request) =>
    ['requested', 'needs_attention'].includes(request.status),
  )
  const nextStep = visibleSteps.find((step) => step.status === 'action_needed')
  const nextRequest =
    pendingRequests.find((request) => request.status === 'needs_attention') ?? pendingRequests[0]
  const nextAction = nextStep
    ? {
        label: `Complete onboarding step: ${nextStep.title}`,
        tab: 'onboarding' as PortalTab,
      }
    : nextRequest
      ? {
          label:
            nextRequest.status === 'needs_attention'
              ? `Review feedback and replace file for: ${nextRequest.title}`
              : `Upload requested document: ${nextRequest.title}`,
          tab: 'requests' as PortalTab,
        }
      : null

  const percent =
    onboarding && onboarding.requiredStepCount > 0
      ? Math.round((onboarding.completedRequiredCount / onboarding.requiredStepCount) * 100)
      : onboarding && onboarding.totalStepCount === 0
        ? 0
        : onboarding?.status === 'completed'
          ? 100
          : 0

  const allDocuments = context.requests.flatMap((request) =>
    request.submissions.map((submission) => ({ request, submission })),
  )

  const deadlines = [
    ...visibleSteps
      .filter((step) => step.dueAt && step.status !== 'completed')
      .map((step) => ({ id: `step-${step.id}`, title: step.title, dueAt: step.dueAt! })),
    ...context.requests
      .filter((request) => request.dueAt && !['accepted', 'cancelled'].includes(request.status))
      .map((request) => ({ id: `req-${request.id}`, title: request.title, dueAt: request.dueAt! })),
  ].sort((a, b) => a.dueAt.localeCompare(b.dueAt))

  async function submitStep(step: PortalStep) {
    if (busyStep) return
    const draft = (stepDrafts[step.id] ?? step.clientResponse ?? '').trim()
    if (!draft) {
      setActionError('Enter a response before submitting.')
      return
    }
    setBusyStep(step.id)
    setActionError(null)
    setNotice(null)
    try {
      await submitClientPortalStep({
        firmId: context.firm.id,
        clientId: context.client.id,
        stepId: step.id,
        response: draft,
      })
      await query.refetch({ force: true })
      setNotice(`Response submitted for "${step.title}". Your firm will review it.`)
    } catch (caught) {
      setActionError(
        workspaceErrorMessage(caught, 'Could not submit your response. Please try again.'),
      )
    } finally {
      setBusyStep(null)
    }
  }

  async function uploadRequestFile(request: PortalDocumentRequest) {
    if (uploadingRequest) return
    const file = selectedFiles[request.id]
    if (!file) {
      setActionError('Choose a file to upload first.')
      return
    }
    if (file.size <= 0 || file.size > PORTAL_MAX_UPLOAD_BYTES) {
      setActionError('Choose a file larger than 0 bytes and no more than 5 MB.')
      return
    }
    if (!(PORTAL_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
      setActionError('That file type is not supported. Upload a PDF, image, text, or DOCX file.')
      return
    }
    setUploadingRequest(request.id)
    setActionError(null)
    setNotice(null)
    try {
      const ticket = await prepareClientPortalUpload({
        firmId: context.firm.id,
        clientId: context.client.id,
        requestId: request.id,
        fileName: file.name,
        contentType: file.type,
        size: file.size,
      })
      await uploadPortalFile(ticket.storagePath, file)
      await submitClientPortalDocument({
        firmId: context.firm.id,
        clientId: context.client.id,
        requestId: request.id,
        submissionId: ticket.submissionId,
        fileName: file.name,
        contentType: file.type,
        size: file.size,
      })
      setSelectedFiles((current) => ({ ...current, [request.id]: null }))
      await query.refetch({ force: true })
      setNotice(`"${file.name}" uploaded for "${request.title}".`)
    } catch (caught) {
      setActionError(workspaceErrorMessage(caught, 'Could not upload that file. Please try again.'))
    } finally {
      setUploadingRequest(null)
    }
  }

  async function downloadSubmission(submission: PortalSubmission) {
    if (downloadingId) return
    setDownloadingId(submission.id)
    setActionError(null)
    try {
      const blob = await downloadPortalFile(submission.storagePath)
      triggerBlobDownload(blob, submission.fileName)
    } catch {
      setActionError('Could not download that file. Please try again.')
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <PortalShell context={context}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
              Client Portal
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-brand-navy sm:text-3xl">
              Welcome, {context.client.primaryContactName || context.client.displayName}
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              {context.client.displayName} · {context.firm.displayName}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void query.refetch({ force: true })}
            disabled={query.isFetching}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>

        {actionError ? (
          <p
            role="alert"
            className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
          >
            {actionError}
          </p>
        ) : null}
        {notice ? (
          <p
            role="status"
            className="rounded-lg border border-state-success/25 bg-state-success-tint px-3 py-2 text-sm text-state-success"
          >
            {notice}
          </p>
        ) : null}
        {query.error ? (
          <RefreshErrorNotice onRetry={() => void query.refetch({ force: true })} />
        ) : null}

        <div
          role="tablist"
          aria-label="Client Portal sections"
          className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface-default p-1"
        >
          {(
            [
              ['home', 'Home', Home],
              ['onboarding', 'Onboarding', ClipboardList],
              [
                'requests',
                `Requests${pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}`,
                FileText,
              ],
              ['documents', 'Documents', FolderOpen],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                tab === value
                  ? 'bg-brand-blue-tint text-brand-blue'
                  : 'text-text-secondary hover:bg-surface-subtle hover:text-text-navy'
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {tab === 'home' ? (
          <div className="space-y-5">
            {nextAction ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-blue-border bg-brand-blue-tint p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0 text-brand-blue"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-brand-blue uppercase">
                      Next step
                    </p>
                    <p className="mt-1 text-sm font-medium text-brand-navy">{nextAction.label}</p>
                  </div>
                </div>
                <Button type="button" size="sm" onClick={() => setTab(nextAction.tab)}>
                  Open
                </Button>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-xl border border-state-success/25 bg-state-success-tint p-4 text-sm text-state-success">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                You&apos;re all caught up. Nothing is waiting on you right now.
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <h2 className="text-base font-semibold text-brand-navy">Onboarding progress</h2>
                </CardHeader>
                <CardContent className="space-y-4">
                  {onboarding ? (
                    <>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-text-secondary">
                          {onboarding.completedRequiredCount} of {onboarding.requiredStepCount}{' '}
                          required steps complete
                        </span>
                        <span className="font-semibold text-brand-navy tabular-nums">
                          {percent}%
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                        aria-label="Onboarding progress"
                        className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
                      >
                        <div
                          className="h-full rounded-full bg-brand-blue"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      {visibleSteps.length === 0 ? (
                        <p className="text-sm text-text-muted">
                          No onboarding steps have been shared with you yet.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {visibleSteps.map((step) => {
                            const badge = STEP_STATUS[step.status] ?? STEP_STATUS.not_started
                            return (
                              <li key={step.id} className="flex items-start justify-between gap-3">
                                <span className="text-sm text-text-primary">{step.title}</span>
                                <StatusBadge label={badge.label} tone={badge.tone} />
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-text-muted">No onboarding is active.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <h2 className="text-base font-semibold text-brand-navy">Outstanding requests</h2>
                </CardHeader>
                <CardContent className="space-y-3">
                  {context.requests.filter((request) => request.status !== 'accepted').length ===
                  0 ? (
                    <p className="text-sm text-text-muted">No outstanding document requests.</p>
                  ) : (
                    <ul className="space-y-2.5">
                      {context.requests
                        .filter((request) => request.status !== 'accepted')
                        .map((request) => {
                          const badge = REQUEST_STATUS[request.status] ?? REQUEST_STATUS.requested
                          return (
                            <li
                              key={request.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-canvas px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-text-primary">
                                  {request.title}
                                </p>
                                {request.dueAt ? (
                                  <p className="text-xs text-text-muted">
                                    Due {formatDateInZone(request.dueAt, context.firm.timezone)}
                                  </p>
                                ) : null}
                              </div>
                              <StatusBadge label={badge.label} tone={badge.tone} />
                            </li>
                          )
                        })}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <h2 className="flex items-center gap-2 text-base font-semibold text-brand-navy">
                  <Clock className="size-4 text-brand-blue" aria-hidden="true" />
                  Deadlines
                </h2>
              </CardHeader>
              <CardContent>
                {deadlines.length === 0 ? (
                  <p className="text-sm text-text-muted">No upcoming deadlines.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {deadlines.map((deadline) => (
                      <li
                        key={deadline.id}
                        className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
                      >
                        <span className="text-text-primary">{deadline.title}</span>
                        <span className="text-xs text-text-muted tabular-nums">
                          {formatDateTimeInZone(deadline.dueAt, context.firm.timezone)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}

        {tab === 'onboarding' ? (
          <div className="space-y-3">
            {!onboarding || visibleSteps.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No onboarding steps shared yet"
                description="Your accounting firm will share onboarding steps here when they need information or action from you."
              />
            ) : (
              visibleSteps.map((step) => {
                const badge = STEP_STATUS[step.status] ?? STEP_STATUS.not_started
                const draft = stepDrafts[step.id] ?? step.clientResponse ?? ''
                return (
                  <Card key={step.id}>
                    <CardContent className="space-y-3 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="font-semibold text-brand-navy">{step.title}</h2>
                          {step.description ? (
                            <p className="mt-1 text-sm text-text-secondary">{step.description}</p>
                          ) : null}
                        </div>
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </div>
                      <p className="text-xs text-text-muted">
                        {step.isRequired ? 'Required' : 'Optional'}
                        {step.dueAt
                          ? ` · Due ${formatDateTimeInZone(step.dueAt, context.firm.timezone)}`
                          : ''}
                      </p>
                      {step.clientSubmittedAt ? (
                        <div className="rounded-lg border border-border bg-surface-canvas p-3 text-sm">
                          <p className="text-xs font-medium text-text-muted">
                            Your response · submitted{' '}
                            {formatDateTimeInZone(step.clientSubmittedAt, context.firm.timezone)}
                          </p>
                          <p className="mt-1 whitespace-pre-line text-text-primary">
                            {step.clientResponse}
                          </p>
                          {step.status === 'submitted' ? (
                            <p className="mt-2 text-xs text-state-info">
                              Waiting for your firm to review this submission.
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                      {step.clientActionRequired && step.status !== 'completed' ? (
                        <div className="space-y-2">
                          <label
                            htmlFor={`portal-step-response-${step.id}`}
                            className="text-xs font-medium text-text-secondary"
                          >
                            {step.clientSubmittedAt ? 'Update your response' : 'Your response'}
                          </label>
                          <Textarea
                            id={`portal-step-response-${step.id}`}
                            rows={3}
                            value={draft}
                            onChange={(event) => {
                              const value = event.target.value
                              setStepDrafts((current) => ({ ...current, [step.id]: value }))
                            }}
                            placeholder="Provide the information your firm requested."
                            maxLength={2000}
                          />
                          <div className="flex justify-end">
                            <Button
                              type="button"
                              size="sm"
                              disabled={busyStep !== null || draft.trim().length === 0}
                              onClick={() => void submitStep(step)}
                            >
                              {busyStep === step.id
                                ? 'Submitting…'
                                : step.clientSubmittedAt
                                  ? 'Update response'
                                  : 'Submit response'}
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        ) : null}

        {tab === 'requests' ? (
          <div className="space-y-4">
            {context.requests.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No document requests"
                description="When your accounting firm requests a document, it will appear here with upload instructions."
              />
            ) : (
              context.requests.map((request) => {
                const badge = REQUEST_STATUS[request.status] ?? REQUEST_STATUS.requested
                const canUpload = ['requested', 'needs_attention'].includes(request.status)
                const selected = selectedFiles[request.id] ?? null
                return (
                  <Card key={request.id}>
                    <CardContent className="space-y-4 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="font-semibold text-brand-navy">{request.title}</h2>
                          {request.instructions ? (
                            <p className="mt-1 text-sm text-text-secondary">
                              {request.instructions}
                            </p>
                          ) : null}
                          <p className="mt-1 text-xs text-text-muted">
                            {request.dueAt
                              ? `Due ${formatDateTimeInZone(request.dueAt, context.firm.timezone)}`
                              : 'No due date set'}
                          </p>
                        </div>
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </div>

                      {request.submissions.length > 0 ? (
                        <ul className="space-y-2">
                          {request.submissions.map((submission) => {
                            const subBadge = REQUEST_STATUS[submission.status] ?? {
                              label: submission.status,
                              tone: 'neutral' as StatusTone,
                            }
                            return (
                              <li
                                key={submission.id}
                                className="rounded-lg border border-border bg-surface-canvas p-3"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-text-primary">
                                      {submission.fileName}
                                    </p>
                                    <p className="text-xs text-text-muted">
                                      {formatBytes(submission.size)} · Uploaded{' '}
                                      {formatDateTimeInZone(
                                        submission.createdAt,
                                        context.firm.timezone,
                                      )}
                                    </p>
                                    {submission.reviewNote ? (
                                      <p className="mt-1 text-xs text-text-secondary">
                                        Firm note: {submission.reviewNote}
                                      </p>
                                    ) : null}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <StatusBadge label={subBadge.label} tone={subBadge.tone} />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      disabled={downloadingId === submission.id}
                                      onClick={() => void downloadSubmission(submission)}
                                    >
                                      <Download className="size-3.5" aria-hidden="true" />
                                      {downloadingId === submission.id
                                        ? 'Downloading…'
                                        : 'Download'}
                                    </Button>
                                  </div>
                                </div>
                              </li>
                            )
                          })}
                        </ul>
                      ) : (
                        <p className="text-xs text-text-muted">No file submitted yet.</p>
                      )}

                      {canUpload ? (
                        <div className="space-y-2 rounded-lg border border-border bg-surface-canvas p-3">
                          <label
                            htmlFor={`portal-request-file-${request.id}`}
                            className="text-xs font-medium text-text-secondary"
                          >
                            {request.status === 'needs_attention'
                              ? 'Upload a replacement file'
                              : 'Upload requested file'}
                          </label>
                          <input
                            id={`portal-request-file-${request.id}`}
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx"
                            onChange={(event) => {
                              const file = event.target.files?.[0] ?? null
                              setSelectedFiles((current) => ({
                                ...current,
                                [request.id]: file,
                              }))
                            }}
                            className="block w-full text-sm text-text-secondary file:mr-3 file:rounded-md file:border file:border-border file:bg-surface-default file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-navy"
                          />
                          <p className="text-xs text-text-muted">
                            PDF, image, text, or DOCX up to 5 MB.
                          </p>
                          <div className="flex justify-end">
                            <Button
                              type="button"
                              size="sm"
                              disabled={uploadingRequest !== null || !selected}
                              onClick={() => void uploadRequestFile(request)}
                            >
                              <Upload className="size-3.5" aria-hidden="true" />
                              {uploadingRequest === request.id
                                ? 'Uploading…'
                                : request.status === 'needs_attention'
                                  ? 'Replace file'
                                  : 'Upload file'}
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        ) : null}

        {tab === 'documents' ? (
          <div className="space-y-3">
            {allDocuments.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No documents yet"
                description="Files you upload for document requests will appear here."
              />
            ) : (
              <Card>
                <CardContent className="px-0">
                  <ul className="divide-y divide-border">
                    {allDocuments.map(({ request, submission }) => (
                      <li
                        key={`${request.id}-${submission.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-text-primary">
                            {submission.fileName}
                          </p>
                          <p className="text-xs text-text-muted">
                            {request.title} · {formatBytes(submission.size)} ·{' '}
                            {formatDateInZone(submission.createdAt, context.firm.timezone)}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={downloadingId === submission.id}
                          onClick={() => void downloadSubmission(submission)}
                        >
                          <Download className="size-3.5" aria-hidden="true" />
                          {downloadingId === submission.id ? 'Downloading…' : 'Download'}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        ) : null}
      </div>
    </PortalShell>
  )
}
