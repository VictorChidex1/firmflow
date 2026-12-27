import { useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'

import { useAuth } from '@/lib/auth/authContext'
import { usePlatformAdmin } from '@/lib/auth/platformAdminContext'
import {
  prefetchCoreWorkspaceTabs,
  prefetchWorkspaceTab,
  type PrefetchContext,
} from '@/lib/data/prefetchWorkspace'
import { ADMIN_NAV, WORKSPACE_NAV, type NavItem } from '@/lib/navigation'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { cn } from '@/lib/utils'

interface NavSectionProps {
  title: string
  items: NavItem[]
  onNavigate?: () => void
  onPrefetch?: (to: string) => void
}

function NavSection({ title, items, onNavigate, onPrefetch }: NavSectionProps) {
  return (
    <div>
      <h2 className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-text-muted uppercase">
        {title}
      </h2>
      <ul className="space-y-0.5">
        {items.map((item) => (
          <NavItemLink key={item.to} item={item} onNavigate={onNavigate} onPrefetch={onPrefetch} />
        ))}
      </ul>
    </div>
  )
}

function NavItemLink({
  item,
  onNavigate,
  onPrefetch,
}: {
  item: NavItem
  onNavigate?: () => void
  onPrefetch?: (to: string) => void
}) {
  const Icon = item.icon
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        onMouseEnter={() => onPrefetch?.(item.to)}
        onFocus={() => onPrefetch?.(item.to)}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
            isActive
              ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
              : 'font-medium text-text-secondary hover:bg-surface-subtle hover:text-brand-navy',
          )
        }
      >
        <Icon className="size-[18px] shrink-0" aria-hidden="true" />
        {item.label}
      </NavLink>
    </li>
  )
}

interface SidebarNavProps {
  /** Called after a nav link is activated (used to close the mobile sheet). */
  onNavigate?: () => void
}

/**
 * Firm Workspace sidebar (design §6.3, §9.1). The full horizontal logo lockup
 * sits on the light sidebar surface with clear space; it is never recolored,
 * cropped, or placed on a dark background (§4.2–§4.3).
 */
export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const { user } = useAuth()
  const { isAdmin } = usePlatformAdmin()
  const { activeFirm, activeRole } = useWorkspace()
  const adminItems = ADMIN_NAV.filter(
    (item) => (!item.requiresAuth || user) && (!item.requiresPlatformAdmin || isAdmin),
  )
  const firmId = activeFirm?.id ?? ''
  const userId = user?.uid ?? ''
  const canPrefetch = import.meta.env.MODE !== 'test'

  const context: PrefetchContext = {
    firmId,
    userId,
    role: activeRole,
    isAdmin,
  }

  useEffect(() => {
    if (!canPrefetch || !firmId || !userId) return
    let cancelled = false
    let idleId: number | null = null
    let timeoutId: number | null = null
    const run = () => {
      if (cancelled) return
      prefetchCoreWorkspaceTabs({ firmId, userId, role: activeRole, isAdmin })
    }
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(run, { timeout: 1500 })
    } else {
      timeoutId = window.setTimeout(run, 700)
    }
    return () => {
      cancelled = true
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      }
      if (timeoutId !== null) window.clearTimeout(timeoutId)
    }
  }, [canPrefetch, firmId, userId, activeRole, isAdmin])

  function handlePrefetch(to: string) {
    if (!canPrefetch) return
    prefetchWorkspaceTab(to, context)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-sidebar-border px-5">
        <Link
          to="/app"
          onClick={onNavigate}
          className="inline-flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
        >
          <img
            src="/images/firmflow-logo.png"
            alt="FirmFlow"
            width={2172}
            height={724}
            className="h-8 w-auto"
          />
        </Link>
      </div>
      <nav
        aria-label="Primary navigation"
        className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5"
      >
        <NavSection
          title="Workspace"
          items={WORKSPACE_NAV}
          onNavigate={onNavigate}
          onPrefetch={handlePrefetch}
        />
        <NavSection
          title="Administration"
          items={adminItems}
          onNavigate={onNavigate}
          onPrefetch={handlePrefetch}
        />
      </nav>
    </div>
  )
}
