import {
  Building2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  ListChecks,
  Send,
  Target,
  Users,
} from 'lucide-react'

import { FirmWorkspacePreview } from '../previews/FirmWorkspacePreview'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { WORKSPACE_FEATURES } from './content'

const FEATURE_ICONS = [
  Target,
  Building2,
  ClipboardList,
  ListChecks,
  Send,
  FileText,
  Users,
  LayoutDashboard,
]

/** Section 4 — Firm Workspace: internal operations capabilities + dashboard preview. */
export function FirmWorkspaceSection() {
  return (
    <SectionContainer id="workspace" labelledBy="workspace-heading" className="bg-surface-canvas">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14">
        <div className="min-w-0 space-y-6">
          <SectionHeading
            id="workspace-heading"
            eyebrow="Firm Workspace"
            title="Run the firm’s day-to-day work in one place."
            description="A private operational workspace for owners, administrators, managers and staff — with clear ownership, status and next actions across every client relationship."
          />

          <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {WORKSPACE_FEATURES.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] ?? Target
              return (
                <li key={feature.title} className="flex gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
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

        <FirmWorkspacePreview />
      </div>
    </SectionContainer>
  )
}
