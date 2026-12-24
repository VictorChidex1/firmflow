import { CONTACT_ENQUIRY_TYPE_LABELS, CONTACT_ENQUIRY_TYPES } from '@firmflow/shared'
import { Bell, Inbox, ShieldCheck } from 'lucide-react'

import { usePageTitle } from '@/lib/seo'

import { PageContainer } from '../shared/PageContainer'
import { PageHero } from '../shared/PageHero'
import { ContactForm } from './ContactForm'

const ENQUIRY_TYPE_HINTS: Record<string, string> = {
  general: 'Questions about FirmFlow, partnerships or anything else.',
  product: 'Questions about the Firm Workspace, Client Portal or specific workflows.',
  support: 'Help with an existing account or workspace.',
  'custom-requirements': 'Multi-office setup, custom workflows or bespoke implementation.',
}

const NEXT_STEPS = [
  {
    icon: Inbox,
    title: 'Your message is stored securely',
    description: 'The form writes to a private FirmFlow contact inbox — it is not shared publicly.',
  },
  {
    icon: Bell,
    title: 'The team reviews it',
    description: 'New enquiries appear in the contact inbox for review.',
  },
  {
    icon: ShieldCheck,
    title: 'We reply if needed',
    description:
      'If a response is needed we use the work email you provide. No auto-reply email is sent.',
  },
]

/** Public contact page — form submission stores enquiries in the Firestore contact inbox. */
export function ContactPage() {
  usePageTitle('Contact — FirmFlow')

  return (
    <div>
      <PageHero
        eyebrow="Contact"
        title="Talk to the team behind FirmFlow"
        description="Questions about the product, your firm's requirements or working with CV Digitals? Send us a message and it will land in our contact inbox."
      />

      <section aria-labelledby="contact-form-heading" className="bg-surface-canvas py-14 sm:py-20">
        <PageContainer>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
            <div className="min-w-0 space-y-8">
              <div className="space-y-3">
                <h2
                  id="contact-form-heading"
                  className="text-[26px] leading-tight font-bold tracking-tight text-brand-navy sm:text-[30px]"
                >
                  Send us a message
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-text-secondary sm:text-[15px]">
                  Tell us a little about your firm and what you would like to discuss. Fields marked
                  with an asterisk are required.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-brand-navy">What can you ask about?</h3>
                <ul className="space-y-2.5">
                  {CONTACT_ENQUIRY_TYPES.map((type) => (
                    <li
                      key={type}
                      className="flex gap-2 text-sm leading-relaxed text-text-secondary"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-blue"
                      />
                      <span>
                        <span className="font-medium text-text-primary">
                          {CONTACT_ENQUIRY_TYPE_LABELS[type]}
                        </span>{' '}
                        — {ENQUIRY_TYPE_HINTS[type]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4 rounded-xl border border-border bg-surface-default p-5">
                <h3 className="text-sm font-semibold text-brand-navy">What happens next</h3>
                <ul className="space-y-4">
                  {NEXT_STEPS.map((step) => {
                    const Icon = step.icon
                    return (
                      <li key={step.title} className="flex gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium text-brand-navy">{step.title}</p>
                          <p className="text-[13px] leading-relaxed text-text-secondary">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>

            <div className="min-w-0">
              <ContactForm />
            </div>
          </div>
        </PageContainer>
      </section>
    </div>
  )
}
