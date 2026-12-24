/**
 * Single source of truth for FirmFlow public subscription pricing.
 *
 * Catalog: previously approved commercial structure (Starter / Growth / Professional /
 * Enterprise, 20% annual saving). Storage allowances (5 / 25 / 100 GB) follow the
 * product-owner decision to publish proposed storage allowances alongside the approved
 * catalog. Backend entitlement enforcement and billing/checkout are separate future work.
 */

export type BillingInterval = 'monthly' | 'annual'

export type StandardPlanId = 'starter' | 'growth' | 'professional'
export type PlanId = StandardPlanId | 'enterprise'

export interface PricingPlan {
  id: PlanId
  name: string
  positioning: string
  description: string
  /** Monthly price in USD, or null for custom pricing. */
  monthlyPrice: number | null
  /** Annual price in USD (charged once per year), or null for custom pricing. */
  annualPrice: number | null
  teamMemberLimit: number | null
  activeClientLimit: number | null
  storageLimitGb: number | null
  includesClientPortal: boolean | null
  /** Card allowances / capabilities shown for the plan. */
  highlights: string[]
  badge?: string
  highlighted?: boolean
  requiresContact?: boolean
  priceNote?: string
  /** Areas discussed for custom Enterprise arrangements. */
  enterpriseAreas?: string[]
  ctaLabel: string
  ctaHref: string
}

export const PRICING_TITLE = 'FirmFlow Pricing | Subscription Plans for Accounting Firms'
export const PRICING_DESCRIPTION =
  'Explore FirmFlow subscription plans for accounting and bookkeeping firms. Compare monthly and annual USD pricing and find the right plan for your firm.'

export const TRIAL_HREF = '/register'
export const CONTACT_HREF = '/contact'
export const DEMO_HREF = '/demo'
export const PRODUCT_HREF = '/product'

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    positioning: 'For small firms getting organised.',
    description:
      'Everything you need to bring your client records, onboarding and daily operational activities into a more structured environment.',
    monthlyPrice: 89,
    annualPrice: 854.4,
    teamMemberLimit: 1,
    activeClientLimit: 25,
    storageLimitGb: 5,
    includesClientPortal: true,
    highlights: [
      'Up to 1 internal team member.',
      'Up to 25 active clients.',
      '5 GB document storage.',
      'Client Portal access.',
      'Lead and client management.',
      'Client onboarding.',
      'Document requests and uploads.',
      'Basic task management.',
      'Essential operational dashboard.',
      'Firm Workspace.',
    ],
    ctaLabel: 'Start Free Trial',
    ctaHref: TRIAL_HREF,
  },
  {
    id: 'growth',
    name: 'Growth',
    positioning: 'For growing accounting and bookkeeping firms.',
    description:
      'More capacity for firms managing an expanding client base, a growing team and more operational activity.',
    monthlyPrice: 119,
    annualPrice: 1142.4,
    teamMemberLimit: 3,
    activeClientLimit: 100,
    storageLimitGb: 25,
    includesClientPortal: true,
    badge: 'Most Popular',
    highlighted: true,
    highlights: [
      'Up to 3 internal team members.',
      'Up to 100 active clients.',
      '25 GB document storage.',
      'Client Portal access.',
      'Everything in Starter.',
      'Workflow automation.',
      'Recurring tasks.',
      'Automated reminders.',
      'Team assignments and collaboration.',
      'Advanced operational reporting.',
    ],
    ctaLabel: 'Start Free Trial',
    ctaHref: TRIAL_HREF,
  },
  {
    id: 'professional',
    name: 'Professional',
    positioning: 'For established firms with more complex operations.',
    description:
      'Greater operational capacity for established firms managing larger client portfolios and more team responsibilities.',
    monthlyPrice: 200,
    annualPrice: 1920,
    teamMemberLimit: 5,
    activeClientLimit: 300,
    storageLimitGb: 100,
    includesClientPortal: true,
    highlights: [
      'Up to 5 internal team members.',
      'Up to 300 active clients.',
      '100 GB document storage.',
      'Client Portal access.',
      'Everything in Growth.',
      'Advanced workflow configuration.',
      'Granular team permissions.',
      'Advanced reporting and insights.',
      'Operational workload visibility.',
      'Priority support.',
    ],
    ctaLabel: 'Start Free Trial',
    ctaHref: TRIAL_HREF,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    positioning: 'For firms with complex operational requirements.',
    description:
      'A tailored FirmFlow arrangement for firms with more extensive team structures, operational requirements or commercial needs.',
    monthlyPrice: null,
    annualPrice: null,
    teamMemberLimit: null,
    activeClientLimit: null,
    storageLimitGb: null,
    includesClientPortal: null,
    priceNote: "Let's discuss your requirements.",
    enterpriseAreas: [
      'Tailored capacity requirements.',
      'Larger team structures.',
      'Data and document storage requirements.',
      'Onboarding assistance.',
      'Specific operational configuration requirements.',
      'Commercial and support arrangements.',
    ],
    highlights: [],
    requiresContact: true,
    ctaLabel: 'Contact Us',
    ctaHref: CONTACT_HREF,
  },
]

export interface CapabilityRow {
  feature: string
  /** Aligned with the three standard plans (Starter, Growth, Professional). */
  included: [boolean, boolean, boolean]
}

export const FIRM_OPERATION_CAPABILITIES: string[] = [
  'Firm Workspace',
  'Lead management',
  'Client records',
  'Client onboarding',
  'Document requests and uploads',
  'Client Portal',
  'Task visibility',
  'Follow-up management',
  'Operational overview',
]

export const ADDITIONAL_CAPABILITIES: CapabilityRow[] = [
  { feature: 'Workflow automation', included: [false, true, true] },
  { feature: 'Recurring tasks', included: [false, true, true] },
  { feature: 'Automated reminders', included: [false, true, true] },
  { feature: 'Team assignments and collaboration', included: [false, true, true] },
  { feature: 'Advanced operational reporting', included: [false, true, true] },
  { feature: 'Advanced workflow configuration', included: [false, false, true] },
  { feature: 'Granular team permissions', included: [false, false, true] },
  { feature: 'Operational workload visibility', included: [false, false, true] },
  { feature: 'Priority support', included: [false, false, true] },
]

export function getStandardPlans(): Array<PricingPlan & { id: StandardPlanId }> {
  return PRICING_PLANS.filter(
    (plan): plan is PricingPlan & { id: StandardPlanId } => plan.id !== 'enterprise',
  )
}

export function getEnterprisePlan(): PricingPlan {
  const plan = PRICING_PLANS.find((candidate) => candidate.id === 'enterprise')
  if (!plan) throw new Error('Enterprise plan missing from pricing catalog')
  return plan
}

/** Formats USD consistently (whole dollars without cents, fractional amounts with two decimals). */
export function formatUsd(amount: number, forceCents = false): string {
  const needsCents = forceCents || !Number.isInteger(amount)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: needsCents ? 2 : 0,
    maximumFractionDigits: needsCents ? 2 : 0,
  }).format(amount)
}

/** Annual price divided by 12, rounded to cents (derived — never hardcoded). */
export function getAnnualMonthlyEquivalent(plan: PricingPlan): number | null {
  if (plan.annualPrice === null) return null
  return Math.round((plan.annualPrice / 12) * 100) / 100
}

export function getPlanSavingsPercent(plan: PricingPlan): number | null {
  if (plan.monthlyPrice === null || plan.annualPrice === null) return null
  const fullYear = plan.monthlyPrice * 12
  if (fullYear <= 0) return null
  return Math.round((1 - plan.annualPrice / fullYear) * 100)
}

/** Annual discount derived from the configured catalog prices (20% for the approved plans). */
export function getAnnualDiscountPercent(): number {
  const sample = getStandardPlans().find((plan) => plan.monthlyPrice !== null)
  return (sample && getPlanSavingsPercent(sample)) ?? 0
}

export interface PricingFeatureRow {
  feature: string
  values: string[]
}

export interface PricingComparisonGroup {
  id: string
  title: string
  rows: PricingFeatureRow[]
}

/** Builds comparison-table groups from the same catalog used by the plan cards. */
export function getComparisonGroups(): PricingComparisonGroup[] {
  const standards = getStandardPlans()
  const includedLabel = (included: boolean) => (included ? 'Included' : 'Not included')

  return [
    {
      id: 'capacity',
      title: 'Plan capacity',
      rows: [
        {
          feature: 'Internal team members',
          values: standards.map((plan) => String(plan.teamMemberLimit ?? 'Custom')),
        },
        {
          feature: 'Active clients',
          values: standards.map((plan) => String(plan.activeClientLimit ?? 'Custom')),
        },
        {
          feature: 'Document storage',
          values: standards.map((plan) =>
            plan.storageLimitGb === null ? 'Custom' : `${plan.storageLimitGb} GB`,
          ),
        },
        {
          feature: 'Client Portal',
          values: standards.map((plan) => includedLabel(Boolean(plan.includesClientPortal))),
        },
      ],
    },
    {
      id: 'operations',
      title: 'Firm operations',
      rows: FIRM_OPERATION_CAPABILITIES.map((feature) => ({
        feature,
        values: standards.map(() => 'Included'),
      })),
    },
    {
      id: 'additional',
      title: 'Additional capabilities',
      rows: ADDITIONAL_CAPABILITIES.map((row) => ({
        feature: row.feature,
        values: row.included.map((included) => includedLabel(included)),
      })),
    },
  ]
}
