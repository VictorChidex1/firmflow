import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

import { DEMO_CTA, TRIAL_CTA } from '../layout/publicNav'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { HOME_FAQS } from './content'

/** Section 10 — FAQ (accessible accordion) and the final conversion area. */
export function FaqFinalCtaSection() {
  return (
    <SectionContainer id="faq" labelledBy="faq-heading" className="bg-surface-canvas">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
        <SectionHeading
          id="faq-heading"
          eyebrow="FAQ"
          title="Answers to common questions."
          description="What FirmFlow is, who it is for, how the Firm Workspace and Client Portal work together, and how access is separated."
        />

        <Accordion type="single" collapsible className="w-full">
          {HOME_FAQS.map((faq, index) => (
            <AccordionItem key={faq.question} value={`faq-${index + 1}`}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <div className="mt-14 rounded-2xl bg-brand-navy px-6 py-12 text-center sm:px-12 sm:py-16">
        <h2 className="mx-auto max-w-3xl text-[28px] leading-tight font-bold tracking-tight text-white sm:text-[36px]">
          Spend less time managing the process. More time growing your firm.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
          Explore the Firm Workspace and Client Portal in an isolated sample workspace, or start
          your firm’s own trial when you are ready.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="h-11 bg-white px-6 text-[15px] text-brand-navy hover:bg-brand-blue-tint"
          >
            <Link to={DEMO_CTA.to}>
              {DEMO_CTA.label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-11 border-white/40 bg-transparent px-6 text-[15px] text-white hover:bg-white/10 hover:text-white"
          >
            <Link to={TRIAL_CTA.to}>{TRIAL_CTA.label}</Link>
          </Button>
        </div>
      </div>
    </SectionContainer>
  )
}
