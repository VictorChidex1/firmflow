import { Building2, FileText, Lock, ShieldCheck, Users } from 'lucide-react'

import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { SECURITY_PRINCIPLES } from './content'

const PRINCIPLE_ICONS = [Building2, Users, Lock, FileText, ShieldCheck]

/** Section 10 — Security and access control (architectural principles only, no certification claims). */
export function SecuritySection() {
  return (
    <SectionContainer
      id="security"
      labelledBy="security-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-16">
        <SectionHeading
          id="security-heading"
          eyebrow="Access with purpose"
          title="The right people should see the right information."
          description="Accounting firms work with business information and client documents that should not be available to everyone. FirmFlow is designed around distinct firm and client experiences, with access determined by the user's authorised relationship to the firm and its records."
        />

        <ul className="divide-y divide-border border-y border-border">
          {SECURITY_PRINCIPLES.map((principle, index) => {
            const Icon = PRINCIPLE_ICONS[index] ?? ShieldCheck
            return (
              <li key={principle.title} className="flex gap-4 py-5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold text-brand-navy">{principle.title}</h3>
                  <p className="text-[13px] leading-relaxed text-text-secondary">
                    {principle.description}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </SectionContainer>
  )
}
