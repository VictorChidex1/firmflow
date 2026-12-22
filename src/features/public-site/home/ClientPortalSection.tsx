import { ClipboardList, Eye, FileText, FolderOpen, Lock } from 'lucide-react'

import { ClientPortalPreview } from '../previews/ClientPortalPreview'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { PORTAL_CAPABILITIES } from './content'

const CAPABILITY_ICONS = [Lock, ClipboardList, FileText, Eye, FolderOpen]

/** Section 5 — Client Portal: first-class client-facing differentiator. */
export function ClientPortalSection() {
  return (
    <SectionContainer id="portal" labelledBy="portal-heading" className="bg-surface-default">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14">
        <div className="order-2 mx-auto w-full max-w-md min-w-0 lg:order-1 lg:max-w-none">
          <ClientPortalPreview />
        </div>

        <div className="order-1 min-w-0 space-y-6 lg:order-2">
          <SectionHeading
            id="portal-heading"
            eyebrow="Client Portal"
            title="Give clients a simpler way to work with your firm."
            description="A dedicated, low-friction space for your firm’s clients. They sign in separately, see only what your firm shares with them, and always know what is outstanding."
          />

          <ul className="space-y-4">
            {PORTAL_CAPABILITIES.map((capability, index) => {
              const Icon = CAPABILITY_ICONS[index] ?? ClipboardList
              return (
                <li key={capability.title} className="flex gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-brand-navy">{capability.title}</h3>
                    <p className="text-[13px] leading-relaxed text-text-secondary">
                      {capability.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>

          <p className="rounded-lg border border-brand-blue-border bg-brand-blue-tint px-4 py-3 text-sm leading-relaxed text-brand-navy">
            <span className="font-semibold">Not a second firm dashboard.</span> Clients only see the
            items your firm explicitly shares with them — never internal notes, other clients or
            firm-wide records.
          </p>
        </div>
      </div>
    </SectionContainer>
  )
}
