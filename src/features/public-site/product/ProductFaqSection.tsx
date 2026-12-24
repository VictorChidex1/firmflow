import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { PRODUCT_FAQS } from './content'

/** Section 11 — Frequently asked questions (accessible single-open accordion). */
export function ProductFaqSection() {
  return (
    <SectionContainer
      id="faq"
      labelledBy="product-faq-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-14">
        <SectionHeading
          id="product-faq-heading"
          eyebrow="Common questions"
          title="A few things worth knowing about FirmFlow."
        />

        <Accordion type="single" collapsible className="w-full">
          {PRODUCT_FAQS.map((faq, index) => (
            <AccordionItem key={faq.question} value={`product-faq-${index + 1}`}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </SectionContainer>
  )
}
