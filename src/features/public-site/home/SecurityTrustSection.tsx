import { FileText, FolderOpen, Lock, ShieldCheck, UserPlus, Users } from 'lucide-react'

import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { SECURITY_TOPICS } from './content'

const TOPIC_ICONS = [ShieldCheck, Lock, Users, FileText, UserPlus, FolderOpen]

/**
 * Section 9 — Security and Trust. Describes architectural controls only — no
 * certifications, compliance badges, or absolute security claims.
 */
export function SecurityTrustSection() {
  return (
    <SectionContainer id="security" labelledBy="security-heading" className="bg-surface-default">
      <SectionHeading
        id="security-heading"
        align="center"
        eyebrow="Security & trust"
        title="Built to keep firm and client information separate."
        description="Accounting work involves confidential records. FirmFlow’s architecture treats firm-level data separation and role-based access as core requirements — not add-ons."
      />

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SECURITY_TOPICS.map((topic, index) => {
          const Icon = TOPIC_ICONS[index] ?? ShieldCheck
          return (
            <li key={topic.title} className="rounded-xl border border-border bg-surface-canvas p-5">
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                <Icon className="size-4" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-brand-navy">{topic.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                {topic.description}
              </p>
            </li>
          )
        })}
      </ul>
    </SectionContainer>
  )
}
