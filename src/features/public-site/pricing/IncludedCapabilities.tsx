import {
  ArrowRight,
  Building2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  ListChecks,
  Target,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { INCLUDED_CAPABILITIES } from './content'
import { PRODUCT_HREF } from './pricingCatalog'

const CAPABILITY_ICONS = [LayoutDashboard, Building2, Target, ClipboardList, FileText, ListChecks]

/** Section 7 — what's included across FirmFlow. */
export function IncludedCapabilities() {
  return (
    <SectionContainer
      id="included"
      labelledBy="included-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="included-heading"
        eyebrow="The FirmFlow experience"
        title="More than a client list. A connected way to manage your firm's operations."
        description="FirmFlow brings together the operational experiences that support your relationships with prospects, clients and team members."
      />

      <ul className="mt-10 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {INCLUDED_CAPABILITIES.map((capability, index) => {
          const Icon = CAPABILITY_ICONS[index] ?? LayoutDashboard
          return (
            <li key={capability.title} className="min-w-0">
              <div className="flex size-10 items-center justify-center rounded-xl bg-brand-blue-tint text-brand-blue">
                <Icon className="size-[18px]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-brand-navy">{capability.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                {capability.description}
              </p>
            </li>
          )
        })}
      </ul>

      <div className="mt-10">
        <Button asChild variant="outline" className="rounded-full">
          <Link to={PRODUCT_HREF}>
            Explore the Product
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </SectionContainer>
  )
}
