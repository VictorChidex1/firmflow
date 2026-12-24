import { ClipboardList, FileText, LayoutDashboard, Target } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { ACCOUNTING_SOLUTIONS } from './content'
import { AccountingPracticePreview } from './visuals/AccountingPracticePreview'

const SOLUTION_ICONS = [Target, ClipboardList, FileText, LayoutDashboard]

/** Section 4 — solutions for accounting practices (visual left, content right on desktop). */
export function AccountingSolutionsSection() {
  return (
    <SectionContainer
      id="accounting"
      labelledBy="accounting-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
        <Reveal className="order-2 min-w-0 lg:order-1">
          <AccountingPracticePreview />
        </Reveal>

        <div className="order-1 min-w-0 lg:order-2">
          <SectionHeading
            id="accounting-heading"
            eyebrow="For accounting firms"
            title="Create a clearer operational process around every client relationship."
            description={
              <>
                <span className="block">
                  Accounting practices manage multiple client relationships, each with its own
                  information requirements, onboarding activities, communication needs and internal
                  responsibilities.
                </span>
                <span className="mt-2 block">
                  As the number of client relationships increases, it becomes important to have a
                  consistent way to organise the work surrounding those engagements.
                </span>
                <span className="mt-2 block">
                  FirmFlow helps accounting practices coordinate the operational side of their
                  client relationships.
                </span>
              </>
            }
          />

          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {ACCOUNTING_SOLUTIONS.map((solution, index) => {
              const Icon = SOLUTION_ICONS[index] ?? Target
              return (
                <li key={solution.title} className="flex gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-brand-navy">{solution.title}</h3>
                    <p className="text-[13px] leading-relaxed text-text-secondary">
                      {solution.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>

          <p className="mt-8 rounded-xl border border-brand-blue-border bg-brand-blue-tint px-4 py-3.5 text-sm leading-relaxed font-medium text-brand-navy">
            Create a more organised process for managing the operational work that supports your
            accounting services.
          </p>
        </div>
      </div>
    </SectionContainer>
  )
}
