import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { HOW_PRICING_WORKS } from './content'

/** Section 5 — how FirmFlow pricing works. */
export function PricingHowItWorks() {
  return (
    <SectionContainer
      id="how-pricing-works"
      labelledBy="how-pricing-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="how-pricing-heading"
        eyebrow="Straightforward subscriptions"
        title="Know what you're paying for. Know what your plan includes."
        description="FirmFlow subscriptions are designed around the operational capacity your firm needs. Your plan determines the available allowances and capabilities for your firm's workspace."
      />

      <ol className="mt-10 grid gap-8 md:grid-cols-3">
        {HOW_PRICING_WORKS.map((block, index) => (
          <li key={block.title} className="border-t border-border pt-5">
            <span className="text-xs font-semibold tracking-[0.14em] text-brand-blue tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
            <h3 className="mt-2 text-base font-semibold text-brand-navy">{block.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
              {block.description}
            </p>
          </li>
        ))}
      </ol>

      <p className="mt-9 max-w-3xl rounded-xl border border-border bg-surface-canvas px-4 py-3 text-sm leading-relaxed text-text-secondary">
        Client Portal access is part of the firm&apos;s subscription experience. Your clients do not
        need to purchase separate FirmFlow subscriptions.
      </p>
    </SectionContainer>
  )
}
