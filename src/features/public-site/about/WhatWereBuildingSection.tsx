import { ArrowRight, Check, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { ClientPortalDashboardPreview } from '../product/visuals/ClientPortalDashboardPreview'
import { FirmWorkspaceDashboardPreview } from '../product/visuals/FirmWorkspaceDashboardPreview'
import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { CLIENT_PORTAL_CAPABILITIES, FIRM_WORKSPACE_CAPABILITIES } from './content'

function CapabilityList({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-6 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
      {items.map((capability) => (
        <li key={capability} className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
            <Check className="size-2.5" aria-hidden="true" />
          </span>
          <span className="text-sm leading-snug text-text-secondary">{capability}</span>
        </li>
      ))}
    </ul>
  )
}

/** Section 4 — What we're building: Firm Workspace and Client Portal showcases. */
export function WhatWereBuildingSection() {
  return (
    <SectionContainer
      id="what-building"
      labelledBy="what-building-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="what-building-heading"
        eyebrow="The product"
        title="One platform. Two connected experiences."
        description="FirmFlow brings together the internal operational environment of an accounting firm and the client-facing experience of working with that firm. Both experiences are designed around the same client relationship, while maintaining different access and responsibilities."
      />

      <div className="mt-12 grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
        <Reveal className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-brand-blue uppercase">
            Experience 01 — Firm Workspace
          </p>
          <h3 className="mt-3 text-[26px] leading-tight font-bold tracking-tight text-brand-navy sm:text-[32px]">
            A workspace for the people running the firm.
          </h3>
          <p className="mt-3 text-base leading-relaxed text-text-secondary">
            The Firm Workspace is designed for authorised firm owners, administrators and team
            members. It provides an environment for organising prospects, maintaining client
            records, coordinating onboarding, managing document requests and keeping daily
            activities visible.
          </p>

          <CapabilityList items={FIRM_WORKSPACE_CAPABILITIES} />

          <Button
            asChild
            size="lg"
            variant="outline"
            className="group mt-7 h-11 rounded-full border-border-strong px-6 text-[15px]"
          >
            <Link to="/product">
              Explore the Product
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Button>
        </Reveal>

        <Reveal delay={0.1} className="min-w-0">
          <FirmWorkspaceDashboardPreview />
        </Reveal>
      </div>

      <div className="mt-16 grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14">
        <Reveal delay={0.05} className="order-2 min-w-0 lg:order-1">
          <ClientPortalDashboardPreview />
        </Reveal>

        <Reveal className="order-1 min-w-0 lg:order-2">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-brand-blue uppercase">
            Experience 02 — Client Portal
          </p>
          <h3 className="mt-3 text-[26px] leading-tight font-bold tracking-tight text-brand-navy sm:text-[32px]">
            A dedicated experience for the people you serve.
          </h3>
          <p className="mt-3 text-base leading-relaxed text-text-secondary">
            The Client Portal gives authorised clients a separate place to interact with their
            accounting firm. Clients can access onboarding requirements, view document requests,
            submit requested files and understand relevant outstanding activities.
          </p>

          <CapabilityList items={CLIENT_PORTAL_CAPABILITIES} />

          <p className="mt-6 flex items-start gap-2.5 rounded-xl border border-brand-blue-border bg-brand-blue-tint px-3.5 py-3 text-sm leading-relaxed text-brand-navy">
            <Lock className="mt-0.5 size-4 shrink-0 text-brand-blue" aria-hidden="true" />
            <span>Clients do not gain access to the firm&apos;s internal Firm Workspace.</span>
          </p>

          <Button
            asChild
            size="lg"
            variant="outline"
            className="group mt-7 h-11 rounded-full border-border-strong px-6 text-[15px]"
          >
            <Link to="/product#client-portal">
              Discover the Client Portal
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Button>
        </Reveal>
      </div>
    </SectionContainer>
  )
}
