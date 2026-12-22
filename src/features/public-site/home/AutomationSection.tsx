import { Bell, Clock, Send } from 'lucide-react'

import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { AUTOMATION_STEPS } from './content'

/** Section 6 — Automation: structured reminders with honest email boundaries. */
export function AutomationSection() {
  return (
    <SectionContainer id="automation" labelledBy="automation-heading" className="bg-surface-canvas">
      <SectionHeading
        id="automation-heading"
        align="center"
        eyebrow="Automation & reminders"
        title="Keep routine follow-ups moving without adding busywork."
        description="Structured reminders help the right person act at the right time — while external email always stays under the firm’s control."
      />

      <ol className="mx-auto mt-10 grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {AUTOMATION_STEPS.map((step, index) => (
          <li
            key={step}
            className="flex items-start gap-3 rounded-xl border border-border bg-surface-default p-4"
          >
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-[11px] font-semibold text-brand-blue tabular-nums"
            >
              {index + 1}
            </span>
            <p className="pt-0.5 text-sm leading-snug font-medium text-brand-navy">{step}</p>
          </li>
        ))}
      </ol>

      <div className="mx-auto mt-8 grid max-w-5xl gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface-default p-5">
          <div className="mb-2 flex items-center gap-2">
            <Bell className="size-4 text-brand-blue" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-brand-navy">In-app reminders</h3>
          </div>
          <p className="text-sm leading-relaxed text-text-secondary">
            Due and overdue follow-ups, tasks and onboarding steps are surfaced inside FirmFlow — no
            external email provider required.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface-default p-5">
          <div className="mb-2 flex items-center gap-2">
            <Send className="size-4 text-brand-blue" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-brand-navy">
              External email is never automatic by default
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-text-secondary">
            Email reminders require a firm-approved template and rule, plus a configured provider
            and sending domain. Human review is the default, and contacts marked unsubscribed or
            ineligible are skipped.
          </p>
        </div>
      </div>

      <p className="mx-auto mt-6 flex max-w-5xl items-center justify-center gap-2 text-xs text-text-muted">
        <Clock className="size-3.5 shrink-0" aria-hidden="true" />
        Scheduled reminders run server-side — the dashboard does not need to stay open.
      </p>
    </SectionContainer>
  )
}
