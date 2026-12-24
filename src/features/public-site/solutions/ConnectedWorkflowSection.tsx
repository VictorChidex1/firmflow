import { ArrowRight, Building2, LayoutDashboard, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { CONNECTED_LAYERS } from './content'
import { ConnectedPlatformDiagram } from './visuals/ConnectedPlatformDiagram'

const LAYER_ICONS = [LayoutDashboard, Building2, ShieldCheck]

/** Section 9 — how FirmFlow fits into the firm's workflow. */
export function ConnectedWorkflowSection() {
  return (
    <SectionContainer
      id="connected-workflow"
      labelledBy="connected-workflow-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="connected-workflow-heading"
        align="center"
        eyebrow="A connected way of working"
        title="Bring your operational processes into one connected environment."
        description={
          <>
            <span className="block">
              FirmFlow is designed to support the operational activities surrounding your
              firm&apos;s client relationships.
            </span>
            <span className="mt-2 block">
              It provides an organised environment for your team while giving clients a separate
              portal for the information and actions made available to them.
            </span>
            <span className="mt-2 block">
              The result is a more connected way to manage the work that happens between your firm
              and its clients.
            </span>
          </>
        }
      />

      <ConnectedPlatformDiagram className="mt-11" />

      <ul className="mt-10 grid gap-6 md:grid-cols-3">
        {CONNECTED_LAYERS.map((layer, index) => {
          const Icon = LAYER_ICONS[index] ?? LayoutDashboard
          return (
            <li key={layer.title} className="min-w-0 border-t border-border pt-4">
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                <Icon className="size-4" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-brand-navy">{layer.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                {layer.description}
              </p>
            </li>
          )
        })}
      </ul>

      <div className="mt-10 rounded-xl border border-brand-blue-border bg-brand-blue-tint px-5 py-4 sm:px-6">
        <p className="max-w-4xl text-sm leading-relaxed font-medium text-brand-navy">
          FirmFlow complements the accounting and bookkeeping tools your firm already uses. It
          focuses on operational coordination and client workflows rather than replacing your core
          accounting or financial software.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link
          to="/product"
          className="inline-flex items-center gap-1 rounded-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Explore the full Product page
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
        <Link
          to="/contact"
          className="inline-flex items-center gap-1 rounded-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Contact us
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </SectionContainer>
  )
}
