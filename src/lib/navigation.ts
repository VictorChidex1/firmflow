import {
  Building2,
  ClipboardList,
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
}

/**
 * Main navigation (Projectoverview.md §13.1).
 * Automation is intentionally hidden until Phase 7; Documents is omitted because
 * document upload is deferred (Phase 9 conditional).
 */
export const WORKSPACE_NAV: NavItem[] = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Leads', to: '/leads', icon: Target },
  { label: 'Clients', to: '/clients', icon: Building2 },
  { label: 'Onboarding', to: '/onboarding', icon: ClipboardList },
  { label: 'Tasks', to: '/tasks', icon: ListChecks },
  { label: 'Follow-ups', to: '/follow-ups', icon: Send },
]

export const ADMIN_NAV: NavItem[] = [
  { label: 'Team', to: '/team', icon: Users },
  { label: 'Settings', to: '/settings', icon: Settings },
]
