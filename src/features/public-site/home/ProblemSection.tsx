import { HOME_PROBLEMS } from './content'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'

/** Section 2 — The Problem: restrained editorial list of common operational challenges. */
export function ProblemSection() {
  return (
    <SectionContainer id="problem" labelledBy="problem-heading" className="bg-surface-canvas">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        <SectionHeading
          id="problem-heading"
          eyebrow="The operational reality"
          title="Running a firm means juggling more than client work."
          description="Accounting and bookkeeping teams often coordinate prospects, onboarding, requests and internal work across inboxes, spreadsheets and disconnected tools. These are common friction points — not universal facts."
        />

        <ol className="divide-y divide-border border-y border-border">
          {HOME_PROBLEMS.map((item, index) => (
            <li key={item.title} className="flex gap-4 py-5 first:pt-5 last:pb-5">
              <span
                aria-hidden="true"
                className="w-6 shrink-0 pt-0.5 text-xs font-semibold text-brand-blue tabular-nums"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-brand-navy">{item.title}</h3>
                <p className="text-sm leading-relaxed text-text-secondary">{item.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </SectionContainer>
  )
}
