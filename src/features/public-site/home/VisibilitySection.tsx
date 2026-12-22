import { ClipboardList, FileText, ListChecks, Send, Target, Users } from 'lucide-react'

import { VisibilityPreview } from '../previews/VisibilityPreview'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { VISIBILITY_THEMES } from './content'

const THEME_ICONS = [Target, ClipboardList, FileText, ListChecks, Send, Users]

/** Section 7 — Operational Visibility: what owners can inspect, with illustrative preview. */
export function VisibilitySection() {
  return (
    <SectionContainer
      id="visibility"
      labelledBy="visibility-heading"
      className="bg-surface-default"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
        <div className="min-w-0 space-y-6">
          <SectionHeading
            id="visibility-heading"
            eyebrow="Operational visibility"
            title="See what needs attention across the firm."
            description="FirmFlow brings the state of the firm’s operations into one firm-scoped view, so owners know where to look next instead of piecing status together from several places."
          />

          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {VISIBILITY_THEMES.map((theme, index) => {
              const Icon = THEME_ICONS[index] ?? Target
              return (
                <li key={theme} className="flex items-center gap-2.5 text-sm text-text-secondary">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  {theme}
                </li>
              )
            })}
          </ul>

          <p className="max-w-xl text-sm leading-relaxed text-text-muted">
            Every metric shown in the product is firm-scoped, has a clear date range and links to
            its source records. The preview here is illustrative sample data — not customer results.
          </p>
        </div>

        <div className="mx-auto w-full max-w-md min-w-0 lg:max-w-none">
          <VisibilityPreview />
        </div>
      </div>
    </SectionContainer>
  )
}
