import { FIRM_ROLE_LABELS, type FirmRole } from '@firmflow/shared'
import { Building2, Clock3, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/feedback/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useWorkspace } from '@/lib/workspace/workspaceContext'

import { AccountSecuritySettings } from './AccountSecuritySettings'
import { DangerZoneCard } from './DangerZoneCard'
import { FirmContactSettings } from './FirmContactSettings'
import { FirmProfileSettings } from './FirmProfileSettings'
import { RecentAuditActivity } from './RecentAuditActivity'
import { TeamAccessCard } from './TeamAccessCard'
import { localeLabel } from './settingsLabels'

const SECTION_LINK_CLASS =
  'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-brand-navy focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'

/** Active firm and account settings: profile, contact, security, team, audit, danger zone. */
export function SettingsPage() {
  const { activeFirm, activeRole, profile } = useWorkspace()

  if (!activeFirm) {
    return (
      <div className="space-y-6">
        <PageHeader title="Settings" description="Account details and workspace configuration." />
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={Building2}
              title="No firm selected"
              description="Create a firm or accept an invitation link to configure firm settings. Your account details are shown below."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link to="/app">Set up your firm</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
        <AccountSecuritySettings />
      </div>
    )
  }

  const canEdit = activeRole === 'owner' || activeRole === 'admin'
  const roleLabel = FIRM_ROLE_LABELS[activeRole as FirmRole] ?? activeRole
  const sectionLinks = [
    { href: '#firm-profile', label: 'Firm profile' },
    { href: '#contact-details', label: 'Contact details' },
    { href: '#account-security', label: 'Account & security' },
    { href: '#team-access', label: 'Team & access' },
    ...(canEdit ? [{ href: '#recent-activity', label: 'Recent activity' }] : []),
    { href: '#danger-zone', label: 'Danger zone' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage firm profile, contact details, account security, team access, and workspace governance."
      />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-border bg-surface-default px-5 py-4 shadow-xs">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue-tint text-brand-blue">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-text-muted">Active firm</p>
            <p className="truncate text-sm font-semibold text-brand-navy">
              {activeFirm.displayName}
            </p>
          </div>
        </div>
        <div className="hidden h-8 w-px bg-border sm:block" aria-hidden="true" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-muted">Status</span>
          <StatusBadge label="Active" tone="success" />
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-text-muted" aria-hidden="true" />
          <span className="text-xs text-text-muted">Role</span>
          <span className="text-sm font-medium text-brand-navy">{roleLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock3 className="size-4 text-text-muted" aria-hidden="true" />
          <span className="text-sm text-text-secondary">
            {activeFirm.timezone} · {localeLabel(activeFirm.locale)}
          </span>
        </div>
        {profile?.email ? (
          <span className="ml-auto hidden max-w-[18rem] truncate text-xs text-text-muted xl:inline">
            {profile.email}
          </span>
        ) : null}
      </div>

      {!canEdit ? (
        <div
          role="status"
          className="rounded-xl border border-border bg-surface-canvas px-4 py-3 text-sm leading-relaxed text-text-secondary"
        >
          You have read-only access to firm settings. Only firm owners and admins can update the
          firm profile and contact details.
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav
          aria-label="Settings sections"
          className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface-default p-1.5 lg:sticky lg:top-24 lg:flex-col lg:overflow-visible"
        >
          {sectionLinks.map((link) => (
            <a key={link.href} href={link.href} className={SECTION_LINK_CLASS}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="min-w-0 space-y-6">
          <FirmProfileSettings canEdit={canEdit} />
          <FirmContactSettings canEdit={canEdit} />
          <AccountSecuritySettings />
          <TeamAccessCard />
          {canEdit ? <RecentAuditActivity /> : null}
          <DangerZoneCard />
        </div>
      </div>
    </div>
  )
}
