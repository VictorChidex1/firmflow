import {
  Building2,
  ClipboardList,
  Inbox,
  LayoutDashboard,
  ListChecks,
  Send,
  Settings,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** Match the path exactly (used for the index route). */
  end?: boolean
  /** Only show in navigation when a user is signed in (route is also guarded). */
  requiresAuth?: boolean
  /** Only show in navigation after the server confirms platform-admin access. */
  requiresPlatformAdmin?: boolean
}

/**
 * Firm Workspace navigation (Projectoverview.md §13.1), mounted under `/app`.
 * Automation is intentionally hidden until Phase 7; Documents is omitted because
 * document upload is deferred (Phase 9 conditional).
 */
export const WORKSPACE_NAV: NavItem[] = [
  { label: 'Overview', to: '/app', icon: LayoutDashboard, end: true },
  { label: 'Leads', to: '/app/leads', icon: Target },
  { label: 'Clients', to: '/app/clients', icon: Building2 },
  { label: 'Onboarding', to: '/app/onboarding', icon: ClipboardList },
  { label: 'Tasks', to: '/app/tasks', icon: ListChecks },
  { label: 'Follow-ups', to: '/app/follow-ups', icon: Send },
]

export const ADMIN_NAV: NavItem[] = [
  {
    label: 'Enquiries',
    to: '/app/enquiries',
    icon: Inbox,
    requiresAuth: true,
    requiresPlatformAdmin: true,
  },
  { label: 'Team', to: '/app/team', icon: Users },
  { label: 'Settings', to: '/app/settings', icon: Settings },
]
