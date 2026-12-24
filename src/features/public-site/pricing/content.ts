import { getAnnualDiscountPercent, getStandardPlans } from './pricingCatalog'

const annualDiscount = getAnnualDiscountPercent()
const standardPlanNames = getStandardPlans().map((plan) => plan.name)
const standardPlansList =
  standardPlanNames.length > 1
    ? `${standardPlanNames.slice(0, -1).join(', ')} and ${standardPlanNames.at(-1)}`
    : (standardPlanNames[0] ?? 'FirmFlow')

export interface PricingInfoBlock {
  title: string
  description: string
}

export const HOW_PRICING_WORKS: PricingInfoBlock[] = [
  {
    title: 'Choose your plan',
    description:
      "Select the subscription that matches your firm's current team size, client capacity and operational requirements.",
  },
  {
    title: 'Choose your billing cycle',
    description: `Pay monthly or choose annual billing and save ${annualDiscount}% with the displayed annual prices.`,
  },
  {
    title: 'Grow as your firm evolves',
    description:
      'As your firm takes on more clients or expands its team, you can review your plan and move to a more suitable subscription.',
  },
]

export interface PlanRecommendation {
  planId: 'starter' | 'growth' | 'professional'
  name: string
  fitPoints: string[]
  ctaLabel: string
  ctaHref: string
}

export const PLAN_RECOMMENDATIONS: PlanRecommendation[] = [
  {
    planId: 'starter',
    name: 'Starter',
    fitPoints: [
      "You're a small bookkeeping or accounting practice.",
      "You're establishing more organised client processes.",
      'Your team is small.',
      'You want to bring onboarding and document requests into one environment.',
    ],
    ctaLabel: 'Choose Starter',
    ctaHref: '/register',
  },
  {
    planId: 'growth',
    name: 'Growth',
    fitPoints: [
      'Your firm is taking on more clients.',
      'Several team members coordinate client activities.',
      'You need more operational capacity.',
      'You want a more consistent way to manage daily work.',
    ],
    ctaLabel: 'Choose Growth',
    ctaHref: '/register',
  },
  {
    planId: 'professional',
    name: 'Professional',
    fitPoints: [
      'Your firm manages a larger client portfolio.',
      'Your team has multiple responsibilities.',
      'You need higher capacity.',
      'You want greater visibility across your operations.',
    ],
    ctaLabel: 'Choose Professional',
    ctaHref: '/register',
  },
]

export interface IncludedCapability {
  title: string
  description: string
}

export const INCLUDED_CAPABILITIES: IncludedCapability[] = [
  {
    title: 'Firm Workspace',
    description:
      "Manage your firm's internal operations through a dedicated environment for authorised team members.",
  },
  {
    title: 'Client Portal',
    description:
      'Give clients a separate environment to complete onboarding requirements and submit requested documents.',
  },
  {
    title: 'Lead management',
    description: 'Organise enquiries, prospects and follow-up activities.',
  },
  {
    title: 'Client onboarding',
    description:
      'Maintain a clearer process for collecting information and getting new clients started.',
  },
  {
    title: 'Document management',
    description: 'Organise document requests, submissions and relevant statuses.',
  },
  {
    title: 'Operational coordination',
    description: 'Maintain visibility into tasks, responsibilities and outstanding activities.',
  },
]

export interface PricingFaqItem {
  question: string
  answer: string
}

export const PRICING_FAQS: PricingFaqItem[] = [
  {
    question: 'Is FirmFlow priced in USD?',
    answer: 'Yes. The public FirmFlow subscription prices are displayed in US dollars.',
  },
  {
    question: 'Can I pay monthly or annually?',
    answer: `Yes. FirmFlow offers monthly and annual billing options. Annual subscriptions receive ${annualDiscount}% off compared with paying month by month, based on the displayed subscription prices.`,
  },
  {
    question: `What is the difference between the ${standardPlansList} plans?`,
    answer:
      'The plans are designed for firms with different team sizes, client capacities and operational requirements. Review the comparison table to understand the allowances and capabilities of each subscription.',
  },
  {
    question: 'Does every plan include the Client Portal?',
    answer: `Yes. Client Portal access is included in all three standard plans — ${standardPlansList}.`,
  },
  {
    question: 'Do my clients need to pay for their own FirmFlow subscriptions?',
    answer:
      "No separate subscription is intended for clients accessing the Client Portal through their accounting firm's workspace. The firm's subscription governs its authorised client access, subject to the plan's allowances.",
  },
  {
    question: 'Can I change my subscription later?',
    answer:
      'Your firm may need a different level of capacity as it grows. Review the available subscription options and the applicable plan-change terms before making a change.',
  },
  {
    question: 'Can I explore FirmFlow before paying?',
    answer:
      'Yes. You can explore the live demo without creating an account. The public demo uses illustrative sample data.',
  },
  {
    question: "Is the live demo the same as my firm's workspace?",
    answer:
      'The live demo demonstrates FirmFlow using sample data. A subscribed firm has its own authorised workspace and client relationships.',
  },
  {
    question: 'Does FirmFlow replace accounting software?',
    answer:
      'No. FirmFlow focuses on operational coordination, client onboarding, document collection and related workflows. It is not positioned as a replacement for accounting, bookkeeping, tax preparation or financial reporting software.',
  },
  {
    question: 'Are there additional charges?',
    answer:
      'The displayed subscription price identifies what is included with your plan. Any applicable taxes, additional usage charges or optional services will be disclosed clearly before purchase.',
  },
  {
    question: 'Does Enterprise have a fixed price?',
    answer:
      "Enterprise pricing depends on the firm's approved requirements and commercial arrangement. Contact CV Digitals through the Contact page to discuss those requirements.",
  },
  {
    question: 'How do I get started?',
    answer:
      'Explore the live demo, select a suitable subscription and start a free trial through the registration process.',
  },
]
