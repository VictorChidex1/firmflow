import { Check, ChevronDown } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { getComparisonGroups, getStandardPlans } from './pricingCatalog'

function CellValue({ value }: { value: string }) {
  if (value === 'Included') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-navy">
        <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
          <Check className="size-2.5" aria-hidden="true" />
        </span>
        Included
      </span>
    )
  }
  if (value === 'Not included') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-text-muted">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Not included</span>
      </span>
    )
  }
  return <span className="text-sm font-medium text-text-primary tabular-nums">{value}</span>
}

/** Section 4 — Plan comparison table (desktop table + collapsible mobile categories). */
export function PlanComparison() {
  const plans = getStandardPlans()
  const groups = getComparisonGroups()

  return (
    <SectionContainer
      id="comparison"
      labelledBy="comparison-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="comparison-heading"
        eyebrow="Compare your options"
        title="See what each FirmFlow plan includes."
        description="Compare the available plan allowances and capabilities before choosing the right subscription for your firm."
      />

      <Reveal className="mt-10">
        {/* Desktop / tablet: semantic table */}
        <div
          data-testid="comparison-desktop"
          className="hidden overflow-hidden rounded-2xl border border-border bg-surface-default md:block"
        >
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              FirmFlow plan comparison: allowances and capabilities for the Starter, Growth and
              Professional plans
            </caption>
            <thead>
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="w-[38%] px-5 py-4 text-xs font-semibold tracking-wide text-text-muted uppercase"
                >
                  Feature
                </th>
                {plans.map((plan) => (
                  <th key={plan.id} scope="col" className="px-4 py-4 text-left">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-brand-navy">
                      {plan.name}
                      {plan.highlighted ? (
                        <span className="rounded-full border border-brand-blue-border bg-brand-blue-tint px-2 py-0.5 text-[10px] font-semibold text-brand-blue">
                          Most Popular
                        </span>
                      ) : null}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group.id} className="border-b border-border last:border-b-0">
                <tr className="bg-surface-canvas">
                  <th
                    scope="colgroup"
                    colSpan={plans.length + 1}
                    className="px-5 py-2.5 text-[11px] font-semibold tracking-[0.12em] text-brand-blue uppercase"
                  >
                    {group.title}
                  </th>
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.feature} className="border-t border-border/70">
                    <th scope="row" className="px-5 py-3.5 text-sm font-medium text-text-primary">
                      {row.feature}
                    </th>
                    {row.values.map((value, index) => (
                      <td
                        key={`${row.feature}-${plans[index]?.id ?? index}`}
                        className="px-4 py-3.5"
                      >
                        <CellValue value={value} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        {/* Mobile: collapsible categories with plan names kept visible */}
        <div data-testid="comparison-mobile" className="space-y-3 md:hidden">
          {groups.map((group) => (
            <details
              key={group.id}
              open
              className="group overflow-hidden rounded-xl border border-border bg-surface-default"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 bg-surface-canvas px-4 py-3 text-[11px] font-semibold tracking-[0.12em] text-brand-blue uppercase focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                {group.title}
                <ChevronDown
                  className="size-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <ul className="divide-y divide-border border-t border-border">
                {group.rows.map((row) => (
                  <li key={row.feature} className="space-y-2 px-4 py-3">
                    <p className="text-sm font-medium text-text-primary">{row.feature}</p>
                    <div className="grid grid-cols-3 gap-2">
                      {row.values.map((value, index) => (
                        <div
                          key={`${row.feature}-${plans[index]?.id ?? index}`}
                          className="rounded-md bg-surface-canvas px-2 py-1.5"
                        >
                          <p className="text-[10px] font-medium text-text-muted">
                            {plans[index]?.name ?? `Plan ${index + 1}`}
                          </p>
                          <div className="mt-0.5 text-[12px] leading-snug">
                            <CellValue value={value} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        <p className="mt-5 text-xs leading-relaxed text-text-muted">
          Enterprise plans are tailored to your firm&apos;s requirements — contact us to discuss
          capacity, capabilities and commercial terms.
        </p>
      </Reveal>
    </SectionContainer>
  )
}
