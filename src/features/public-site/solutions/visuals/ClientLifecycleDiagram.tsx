import { Building2, FileText, ListChecks, Target } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

import { StatusBadge } from '@/components/common/StatusBadge'

import { LIFECYCLE_STAGES } from '../content'

const STAGE_ICONS = [Target, Building2, FileText, ListChecks]

const FRAGMENTS = [
  {
    name: 'Northwind Demo LLC',
    detail: 'Avery Synthetic · New enquiry',
    status: 'New',
    tone: 'neutral' as const,
  },
  {
    name: 'Northwind Demo LLC',
    detail: 'Client record · Onboarding started',
    status: 'Onboarding',
    tone: 'info' as const,
  },
  {
    name: 'Proof of business address',
    detail: 'Client Portal · Request submitted',
    status: 'Submitted',
    tone: 'info' as const,
  },
  {
    name: 'Avery Synthetic',
    detail: 'Follow-up call · Owner: Morgan',
    status: 'Due today',
    tone: 'warning' as const,
  },
]

function Fragment({ index }: { index: number }) {
  const fragment = FRAGMENTS[index]
  if (!fragment) return null
  return (
    <div className="mt-4 rounded-xl border border-border bg-surface-canvas p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-text-primary">{fragment.name}</p>
          <p className="truncate text-[10px] text-text-muted">{fragment.detail}</p>
        </div>
        <StatusBadge
          label={fragment.status}
          tone={fragment.tone}
          className="shrink-0 px-1.5 py-0 text-[9px]"
        />
      </div>
    </div>
  )
}

/**
 * Four-stage client lifecycle workflow: horizontal connected steps on desktop,
 * a vertical timeline on mobile, with small illustrative interface fragments.
 */
export function ClientLifecycleDiagram() {
  const reduceMotion = useReducedMotion() ?? false
  const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window
  const animate = !reduceMotion && canObserve

  const itemMotion = (index: number) =>
    animate
      ? {
          initial: { opacity: 0, y: 14 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '0px 0px -60px 0px' },
          transition: { duration: 0.45, ease: 'easeOut' as const, delay: index * 0.08 },
        }
      : {}

  return (
    <div>
      {/* Desktop: horizontal workflow */}
      <div className="relative hidden lg:block">
        <div aria-hidden="true" className="absolute top-4 right-8 left-8 h-px bg-border">
          {animate ? (
            <motion.span
              className="block h-px w-full origin-left bg-brand-blue/60"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          ) : (
            <span className="block h-px w-full bg-brand-blue/60" />
          )}
        </div>
        <ol className="relative grid grid-cols-4 gap-4">
          {LIFECYCLE_STAGES.map((stage, index) => {
            const Icon = STAGE_ICONS[index] ?? Target
            return (
              <motion.li key={stage.title} className="min-w-0" {...itemMotion(index)}>
                <div className="relative z-10 flex size-8 items-center justify-center rounded-full border border-brand-blue-border bg-surface-default text-brand-blue ring-4 ring-surface-default">
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-5 text-[11px] font-semibold tracking-[0.14em] text-brand-blue tabular-nums">
                  {stage.index}
                </p>
                <h3 className="mt-1 text-base font-semibold text-brand-navy">{stage.title}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                  {stage.description}
                </p>
                <Fragment index={index} />
              </motion.li>
            )
          })}
        </ol>
      </div>

      {/* Mobile: vertical timeline */}
      <div className="relative lg:hidden">
        <div aria-hidden="true" className="absolute top-4 bottom-4 left-4 w-px bg-border" />
        <ol className="relative space-y-7">
          {LIFECYCLE_STAGES.map((stage, index) => {
            const Icon = STAGE_ICONS[index] ?? Target
            return (
              <motion.li key={stage.title} className="relative flex gap-4" {...itemMotion(index)}>
                <div className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-blue-border bg-surface-default text-brand-blue ring-4 ring-surface-default">
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-brand-blue tabular-nums">
                    {stage.index}
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold text-brand-navy">{stage.title}</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                    {stage.description}
                  </p>
                  <Fragment index={index} />
                </div>
              </motion.li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
