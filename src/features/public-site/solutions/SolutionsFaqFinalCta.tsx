import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'

import { DEMO_CTA } from '../layout/publicNav'
import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { SOLUTIONS_FAQS } from './content'

const PRICING_CTA = { label: 'View Pricing', to: '/pricing' } as const

/** Section 10 — FAQ accordion followed by the final conversion CTA (one section). */
export function SolutionsFaqFinalCta() {
  return (
    <SectionContainer
      id="faq-cta"
      labelledBy="solutions-faq-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-14">
        <SectionHeading
          id="solutions-faq-heading"
          eyebrow="Common questions"
          title="Questions about using FirmFlow in your firm?"
        />

        <Accordion type="single" collapsible className="w-full">
          {SOLUTIONS_FAQS.map((faq, index) => (
            <AccordionItem key={faq.question} value={`solutions-faq-${index + 1}`}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <Reveal className="mt-14 rounded-2xl bg-brand-navy px-6 py-12 text-center sm:px-12 sm:py-14 lg:py-16">
        <p className="text-xs font-semibold tracking-[0.14em] text-brand-blue-border uppercase">
          Make your firm&apos;s operations work better
        </p>
        <h2 className="mx-auto mt-3 max-w-3xl text-[28px] leading-tight font-bold tracking-tight text-white sm:text-[36px]">
          Your firm deserves a more organised way to work.
        </h2>
        <div className="mx-auto mt-4 max-w-2xl space-y-2 text-sm leading-relaxed text-white/75 sm:text-base">
          <p>
            Bring your leads, client onboarding, document requests and daily operations into one
            connected platform.
          </p>
          <p>Give your team a clearer way to manage work and your clients a better experience.</p>
        </div>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="group h-11 rounded-full bg-white px-6 text-[15px] text-brand-navy hover:bg-brand-blue-tint"
          >
            <Link to={DEMO_CTA.to}>
              {DEMO_CTA.label}
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-11 rounded-full border-white/40 bg-transparent px-6 text-[15px] text-white hover:bg-white/10 hover:text-white"
          >
            <Link to={PRICING_CTA.to}>{PRICING_CTA.label}</Link>
          </Button>
        </div>

        <p className="mt-4 text-xs text-white/65">
          Explore the live demo without creating an account.
        </p>
      </Reveal>
    </SectionContainer>
  )
}
