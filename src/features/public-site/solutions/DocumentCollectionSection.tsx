import { Building2, Check, LayoutDashboard } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { DOCUMENT_CLIENT_CAPABILITIES, DOCUMENT_TEAM_CAPABILITIES } from './content'
import { DocumentCollectionSplitPreview } from './visuals/DocumentCollectionSplitPreview'

/** Section 6 — solving the document collection challenge. */
export function DocumentCollectionSection() {
  return (
    <SectionContainer
      id="document-collection"
      labelledBy="document-collection-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="document-collection-heading"
        eyebrow="Client document management"
        title="Make it easier to know what you need, what has arrived and what is still outstanding."
        description="Document collection is an important part of many accounting and bookkeeping workflows. A firm may need to request several documents from a client, monitor their submission and identify what remains outstanding. FirmFlow connects document requests to the relevant client and gives both the firm and its clients a clearer way to manage the process."
      />

      <div className="mt-9 grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface-default p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
              <LayoutDashboard className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-brand-navy">Firm Workspace experience</h3>
              <p className="text-xs text-text-muted">For your team</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {DOCUMENT_TEAM_CAPABILITIES.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-sm leading-relaxed text-text-secondary"
              >
                <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                  <Check className="size-2.5" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-border bg-surface-default p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
              <Building2 className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-brand-navy">Client Portal experience</h3>
              <p className="text-xs text-text-muted">For your clients</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {DOCUMENT_CLIENT_CAPABILITIES.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-sm leading-relaxed text-text-secondary"
              >
                <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                  <Check className="size-2.5" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Reveal className="mt-8">
        <DocumentCollectionSplitPreview />
      </Reveal>

      <p className="mt-8 max-w-3xl text-base leading-relaxed font-medium text-brand-navy">
        Give document collection a clearer structure, with the firm&apos;s internal workflow and the
        client&apos;s submission experience connected.
      </p>
    </SectionContainer>
  )
}
