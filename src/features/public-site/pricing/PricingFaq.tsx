import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { PRICING_FAQS } from './content'

/** Section 8 — pricing frequently asked questions. */
export function PricingFaq() {
  return (
    <SectionContainer
      id="faq"
      labelledBy="pricing-faq-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-14">
        <SectionHeading
          id="pricing-faq-heading"
          eyebrow="Pricing questions"
          title="Everything you need to know before choosing a plan."
        />

        <Accordion type="single" collapsible className="w-full">
          {PRICING_FAQS.map((faq, index) => (
            <AccordionItem key={faq.question} value={`pricing-faq-${index + 1}`}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </SectionContainer>
  )
}
