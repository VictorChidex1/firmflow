import { ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { ClientPortalDashboardPreview } from './visuals/ClientPortalDashboardPreview'
import { FirmWorkspaceDashboardPreview } from './visuals/FirmWorkspaceDashboardPreview'

/** Section 2 — one connected platform, two connected experiences. */
export function ConnectedWorkspacesSection() {
  return (
    <SectionContainer
      id="connected-workspaces"
      labelledBy="connected-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="connected-heading"
        align="center"
        eyebrow="One platform. Two connected experiences."
        title="Your team has a workspace. Your clients have a portal. Everything works together."
        description={
          <>
            <span className="block">
              Running an accounting firm involves more than managing internal tasks.
            </span>
            <span className="mt-2 block">
              Your team needs a reliable way to organise leads, manage client relationships,
              coordinate onboarding and track daily work. Your clients need a straightforward way to
              provide information, submit documents and understand what their firm needs from them.
            </span>
            <span className="mt-2 block">
              FirmFlow connects these two experiences without exposing internal firm operations to
              clients.
            </span>
          </>
        }
      />

      <div className="mt-11 grid gap-6 md:grid-cols-2">
        <Reveal className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface-default p-4 sm:p-6">
          <FirmWorkspaceDashboardPreview />
          <div className="flex flex-1 flex-col items-start gap-3">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-brand-blue uppercase">
              Firm Workspace
            </p>
            <h3 className="text-xl font-semibold tracking-tight text-brand-navy">
              Your firm&apos;s operational command centre.
            </h3>
            <p className="text-sm leading-relaxed text-text-secondary">
              Manage leads, organise client records, coordinate onboarding, assign tasks, track
              document requests and monitor your team&apos;s work from one environment.
            </p>
            <Button asChild variant="outline" className="mt-2 rounded-full">
              <a href="#firm-workspace">
                Explore Firm Workspace
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </Button>
          </div>
        </Reveal>

        <Reveal
          delay={0.08}
          className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface-default p-4 sm:p-6"
        >
          <ClientPortalDashboardPreview />
          <div className="flex flex-1 flex-col items-start gap-3">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-brand-blue uppercase">
              Client Portal
            </p>
            <h3 className="text-xl font-semibold tracking-tight text-brand-navy">
              A better way for clients to work with your firm.
            </h3>
            <p className="text-sm leading-relaxed text-text-secondary">
              Give clients a dedicated place to complete onboarding, respond to document requests,
              upload files and follow the progress of their outstanding requirements.
            </p>
            <Button asChild variant="outline" className="mt-2 rounded-full">
              <a href="#client-portal">
                Explore Client Portal
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </Button>
          </div>
        </Reveal>
      </div>
    </SectionContainer>
  )
}
