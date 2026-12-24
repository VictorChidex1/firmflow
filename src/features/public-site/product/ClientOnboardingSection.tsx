import { motion, useReducedMotion } from 'motion/react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { ONBOARDING_STAGES } from './content'
import { OnboardingWorkflowPreview } from './visuals/OnboardingWorkflowPreview'

/** Animated vertical connector for the four onboarding stages (respects reduced motion). */
function StageConnector() {
  const reduceMotion = useReducedMotion() ?? false
  const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window

  if (reduceMotion || !canObserve) {
    return <span aria-hidden="true" className="absolute top-4 bottom-4 left-4 w-px bg-border" />
  }

  return (
    <motion.span
      aria-hidden="true"
      className="absolute top-4 bottom-4 left-4 w-px origin-top bg-border"
      initial={{ scaleY: 0 }}
      whileInView={{ scaleY: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
    />
  )
}

/** Section 6 — Client onboarding. */
export function ClientOnboardingSection() {
  return (
    <SectionContainer
      id="client-onboarding"
      labelledBy="client-onboarding-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="client-onboarding-heading"
            eyebrow="A more organised start"
            title="Turn new client onboarding into a clear, manageable process."
            description="Bringing on a new accounting client often involves collecting information, requesting documents, confirming details and coordinating several internal activities. When these requirements are managed informally, important steps can become difficult to track. FirmFlow helps your firm organise the onboarding process and maintain visibility into what has been completed and what still needs attention."
          />

          <ol className="relative mt-8 space-y-6">
            <StageConnector />
            {ONBOARDING_STAGES.map((stage, index) => (
              <li key={stage.title} className="relative flex gap-4">
                <span className="z-10 flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-blue-border bg-surface-default text-[11px] font-semibold text-brand-blue tabular-nums ring-4 ring-surface-canvas">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="pt-1">
                  <h3 className="text-sm font-semibold text-brand-navy">{stage.title}</h3>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-text-secondary">
                    {stage.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <Reveal className="min-w-0">
          <OnboardingWorkflowPreview />
        </Reveal>
      </div>
    </SectionContainer>
  )
}
