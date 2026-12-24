import { Building2, ClipboardList, Eye, FileText } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { BOOKKEEPING_SOLUTIONS } from './content'
import { BookkeepingScenarioPreview } from './visuals/BookkeepingScenarioPreview'

const SOLUTION_ICONS = [Building2, FileText, ClipboardList, Eye]

/** Section 3 — solutions for bookkeeping firms. */
export function BookkeepingSolutionsSection() {
  return (
    <SectionContainer
      id="bookkeeping"
      labelledBy="bookkeeping-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="bookkeeping-heading"
            eyebrow="For bookkeeping practices"
            title="Keep client information, document requests and recurring service activities organised."
            description={
              <>
                <span className="block">
                  Bookkeeping firms work with ongoing client relationships that require consistent
                  information collection, communication and coordination.
                </span>
                <span className="mt-2 block">
                  A client may need to provide bank statements, transaction records, receipts or
                  other documents before the firm can complete its work. When these requirements are
                  handled through scattered messages and informal tracking methods, maintaining
                  visibility can become difficult.
                </span>
                <span className="mt-2 block">
                  FirmFlow provides a more structured environment for organising the operational
                  activities surrounding those client relationships.
                </span>
              </>
            }
          />

          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {BOOKKEEPING_SOLUTIONS.map((solution, index) => {
              const Icon = SOLUTION_ICONS[index] ?? Building2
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
            Spend less time trying to remember where information is and more time keeping client
            work organised.
          </p>
        </div>

        <Reveal className="min-w-0">
          <BookkeepingScenarioPreview />
        </Reveal>
      </div>
    </SectionContainer>
  )
}
