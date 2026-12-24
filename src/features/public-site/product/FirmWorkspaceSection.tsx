import { Building2, LayoutDashboard, ListChecks, Target } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { WORKSPACE_FEATURES } from './content'
import { FirmWorkspaceDashboardPreview } from './visuals/FirmWorkspaceDashboardPreview'

const FEATURE_ICONS = [Target, Building2, ListChecks, LayoutDashboard]

/** Section 3 — Firm Workspace. */
export function FirmWorkspaceSection() {
  return (
    <SectionContainer
      id="firm-workspace"
      labelledBy="firm-workspace-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="firm-workspace-heading"
            eyebrow="Built for your team"
            title="Give your team one place to manage the work behind every client relationship."
            description={
              <>
                <span className="block">
                  FirmFlow&apos;s Firm Workspace gives your accounting practice a structured
                  environment for managing prospects, clients, onboarding activities, documents and
                  daily responsibilities.
                </span>
                <span className="mt-2 block">
                  Instead of switching between disconnected records and manually tracking every
                  outstanding action, your team can work from a shared operational environment.
                </span>
              </>
            }
          />

          <ul className="mt-8 space-y-5">
            {WORKSPACE_FEATURES.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] ?? Target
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

        <Reveal className="min-w-0">
          <FirmWorkspaceDashboardPreview />
        </Reveal>
      </div>
    </SectionContainer>
  )
}
