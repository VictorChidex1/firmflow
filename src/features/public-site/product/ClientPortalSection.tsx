import { ClipboardList, Eye, FileText, Lock, Upload } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { PORTAL_FEATURES } from './content'
import { ClientPortalDashboardPreview } from './visuals/ClientPortalDashboardPreview'

const FEATURE_ICONS = [ClipboardList, Upload, FileText, Eye, Lock]

/** Section 4 — Client Portal. */
export function ClientPortalSection() {
  return (
    <SectionContainer
      id="client-portal"
      labelledBy="client-portal-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
        <Reveal className="order-2 min-w-0 lg:order-1">
          <ClientPortalDashboardPreview />
        </Reveal>

        <div className="order-1 min-w-0 lg:order-2">
          <SectionHeading
            id="client-portal-heading"
            eyebrow="A better client experience"
            title="Give every client a clearer way to work with your firm."
            description={
              <>
                <span className="block">
                  Your clients should not have to search through old emails to find out which
                  documents they need to submit or what information your firm is waiting for.
                </span>
                <span className="mt-2 block">
                  FirmFlow provides a dedicated Client Portal where clients can access the
                  information and actions their accounting firm has made available to them.
                </span>
              </>
            }
          />

          <ul className="mt-8 space-y-5">
            {PORTAL_FEATURES.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] ?? ClipboardList
              return (
                <li key={feature.title} className="flex gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-brand-navy">{feature.title}</h3>
                    <p className="text-[13px] leading-relaxed text-text-secondary">
                      {feature.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </SectionContainer>
  )
}
