import { ArrowLeftRight, Building2, Users, type LucideIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { cn } from '@/lib/utils'

import { ClientPortalPreview } from '../previews/ClientPortalPreview'
import { FirmWorkspacePreview } from '../previews/FirmWorkspacePreview'

type StageViewId = 'connected' | 'workspace' | 'portal'

interface StageView {
  id: StageViewId
  label: string
  icon: LucideIcon
}

const STAGE_VIEWS: StageView[] = [
  { id: 'connected', label: 'Connected view', icon: ArrowLeftRight },
  { id: 'workspace', label: 'Firm Workspace', icon: Users },
  { id: 'portal', label: 'Client Portal', icon: Building2 },
]

/** Decorative floating card illustrating a client-portal update reaching the firm workspace. */
function PortalSyncCard() {
  return (
    <div
      aria-hidden="true"
      className="absolute right-2 bottom-0 z-10 hidden w-[min(22rem,88%)] items-center gap-2.5 rounded-xl border border-brand-blue-border bg-surface-default px-3 py-2.5 shadow-lg shadow-brand-navy/10 sm:flex lg:right-4"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
        <Building2 className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold text-brand-navy">Client Portal updated</p>
        <p className="truncate text-[10px] text-text-secondary">Uploaded a requested document</p>
      </div>
      <StatusBadge label="Under review" tone="info" className="shrink-0 px-1.5 py-0 text-[9px]" />
    </div>
  )
}

/**
 * Interactive hero product showcase. The "Connected view" shows the Firm
 * Workspace with a compact Client Portal update card docked below its bottom
 * edge; the other views focus on one surface at a time. All content is a coded,
 * clearly labelled illustrative preview with synthetic sample data.
 */
export function HeroProductStage({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion() ?? false
  const [view, setView] = useState<StageViewId>('connected')

  return (
    <div className={cn('relative', className)}>
      <div
        aria-hidden="true"
        className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(60%_60%_at_65%_20%,var(--brand-blue-tint),transparent_72%)] blur-2xl"
      />

      <div className="relative rounded-[1.4rem] border border-brand-blue-border/70 bg-surface-default/75 p-2.5 shadow-[0_30px_70px_-32px_rgba(3,16,41,0.35)] backdrop-blur-sm sm:p-3.5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Product preview view"
            className="flex w-full flex-wrap items-center justify-center gap-1 rounded-full border border-border/80 bg-surface-canvas p-1 sm:w-auto sm:justify-start"
          >
            {STAGE_VIEWS.map((item) => {
              const active = item.id === view
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setView(item.id)}
                  className={cn(
                    'relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    active ? 'text-white' : 'text-text-secondary hover:text-brand-navy',
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="hero-stage-view-pill"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-brand-navy shadow-sm"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }
                      }
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Icon className="size-3.5" aria-hidden="true" />
                    {item.label}
                  </span>
                </button>
              )
            })}
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-surface-canvas px-2.5 py-1 text-[11px] font-medium text-text-secondary">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
            Illustrative sample preview
          </span>
        </div>

        <motion.div
          key={view}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: 'easeOut' }}
          className="min-w-0"
        >
          {view === 'portal' ? (
            <div className="mx-auto flex min-h-[19rem] w-full max-w-md items-center sm:min-h-[21rem]">
              <ClientPortalPreview className="w-full" />
            </div>
          ) : view === 'workspace' ? (
            <div className="flex min-h-[19rem] items-center sm:min-h-[21rem]">
              <FirmWorkspacePreview className="w-full" />
            </div>
          ) : (
            <div className="relative pb-0 sm:min-h-[21rem] sm:pb-12">
              <FirmWorkspacePreview />
              <PortalSyncCard />
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
