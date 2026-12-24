import { PageContainer } from '../shared/PageContainer'

/** Section 10 — concise pricing clarification notes (above the shared public footer). */
export function PricingNotes() {
  return (
    <section
      id="pricing-notes"
      aria-label="Pricing notes"
      className="scroll-mt-24 border-t border-border bg-surface-canvas py-9"
    >
      <PageContainer>
        <div className="mx-auto max-w-4xl space-y-2 text-center text-xs leading-relaxed text-text-muted">
          <p>
            All prices are displayed in USD. Annual billing is charged once per year at the
            displayed annual price. Subscription allowances and included capabilities are subject to
            the selected plan and applicable terms.
          </p>
          <p>
            FirmFlow subscription prices apply to accounting and bookkeeping firms using FirmFlow —
            they are not fees an accounting firm charges its own clients.
          </p>
        </div>
      </PageContainer>
    </section>
  )
}
