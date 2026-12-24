import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { PRICING_FAQS } from '@/features/public-site/pricing/content'
import {
  PRICING_DESCRIPTION,
  PRICING_PLANS,
  PRICING_TITLE,
  formatUsd,
  getAnnualDiscountPercent,
  getAnnualMonthlyEquivalent,
  getComparisonGroups,
  getPlanSavingsPercent,
  getStandardPlans,
} from '@/features/public-site/pricing/pricingCatalog'

import { renderApp } from './render'

const SECTION_IDS = [
  'hero',
  'billing-selector',
  'plans',
  'comparison',
  'how-pricing-works',
  'plan-fit',
  'included',
  'faq',
  'final-cta',
  'pricing-notes',
]

function getPlanCard(id: string): HTMLElement {
  return screen.getByTestId(`plan-card-${id}`)
}

describe('pricing catalog (single source of truth)', () => {
  it('uses the approved USD catalog and derives consistent annual arithmetic', () => {
    expect(PRICING_PLANS.map((plan) => plan.name)).toEqual([
      'Starter',
      'Growth',
      'Professional',
      'Enterprise',
    ])

    const standards = getStandardPlans()
    expect(standards.map((plan) => plan.monthlyPrice)).toEqual([89, 119, 200])
    expect(standards.map((plan) => plan.annualPrice)).toEqual([854.4, 1142.4, 1920])
    expect(standards.map((plan) => plan.teamMemberLimit)).toEqual([1, 3, 5])
    expect(standards.map((plan) => plan.activeClientLimit)).toEqual([25, 100, 300])
    expect(standards.map((plan) => plan.storageLimitGb)).toEqual([5, 25, 100])

    for (const plan of standards) {
      expect(getPlanSavingsPercent(plan)).toBe(20)
      const annual = plan.annualPrice ?? 0
      const monthly = plan.monthlyPrice ?? 0
      expect(annual).toBeCloseTo(monthly * 12 * 0.8, 2)
    }
    expect(getAnnualDiscountPercent()).toBe(20)

    expect(getAnnualMonthlyEquivalent(standards[0]!)).toBe(71.2)
    expect(getAnnualMonthlyEquivalent(standards[1]!)).toBe(95.2)
    expect(getAnnualMonthlyEquivalent(standards[2]!)).toBe(160)

    expect(formatUsd(89)).toBe('$89')
    expect(formatUsd(854.4)).toBe('$854.40')
    expect(formatUsd(1142.4)).toBe('$1,142.40')
    expect(formatUsd(1920)).toBe('$1,920')
    expect(formatUsd(71.2, true)).toBe('$71.20')
  })

  it('derives comparison rows from the same plan catalog used by the cards', () => {
    const standards = getStandardPlans()
    const groups = getComparisonGroups()

    expect(groups.map((group) => group.title)).toEqual([
      'Plan capacity',
      'Firm operations',
      'Additional capabilities',
    ])
    const capacity = groups[0]!
    expect(capacity.rows.find((row) => row.feature === 'Internal team members')?.values).toEqual(
      standards.map((plan) => String(plan.teamMemberLimit)),
    )
    expect(capacity.rows.find((row) => row.feature === 'Active clients')?.values).toEqual(
      standards.map((plan) => String(plan.activeClientLimit)),
    )
    expect(capacity.rows.find((row) => row.feature === 'Document storage')?.values).toEqual([
      '5 GB',
      '25 GB',
      '100 GB',
    ])
    expect(capacity.rows.find((row) => row.feature === 'Client Portal')?.values).toEqual([
      'Included',
      'Included',
      'Included',
    ])

    const additional = groups[2]!
    expect(additional.rows.find((row) => row.feature === 'Workflow automation')?.values).toEqual([
      'Not included',
      'Included',
      'Included',
    ])
    expect(additional.rows.find((row) => row.feature === 'Priority support')?.values).toEqual([
      'Not included',
      'Not included',
      'Included',
    ])
  })
})

describe('public pricing page structure and content', () => {
  it('renders exactly the ten approved sections in order with a single H1', async () => {
    renderApp('/pricing')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'The right tools to run your firm. A plan that fits the way you work.',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

    const sections = Array.from(document.querySelectorAll('main section[id]')).map(
      (section) => section.id,
    )
    expect(sections).toEqual(SECTION_IDS)

    expect(screen.queryByText('Coming in a later phase')).not.toBeInTheDocument()
  })

  it('sets the page title, meta description, and active Pricing navigation link', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    expect(document.title).toBe(PRICING_TITLE)
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      PRICING_DESCRIPTION,
    )

    const header = screen.getByRole('banner')
    const nav = within(header).getByRole('navigation', { name: 'Public site' })
    expect(within(nav).getByRole('link', { name: 'Pricing' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('implements the hero copy, CTAs, and reassurance', async () => {
    renderApp('/pricing')

    const hero = document.getElementById('hero') as HTMLElement
    expect(within(hero).getByText(/simple, transparent pricing/i)).toBeInTheDocument()
    expect(
      within(hero).getByText(
        /Choose a subscription that fits your firm's needs and grow into more capacity as your operations evolve\./,
      ),
    ).toBeInTheDocument()
    expect(
      within(hero).getByText('Transparent USD pricing. Monthly and annual billing options.'),
    ).toBeInTheDocument()
    expect(
      within(hero).getByText(
        'Explore the live demo without creating an account. Sample data only.',
      ),
    ).toBeInTheDocument()

    expect(within(hero).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )
    expect(within(hero).getByRole('link', { name: 'Start Free Trial' })).toHaveAttribute(
      'href',
      '/register',
    )
  })
})

describe('billing selector and plan cards', () => {
  it('defaults to monthly pricing with correct amounts, periods, and CTAs', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    const group = screen.getByRole('group', { name: 'Billing interval' })
    const monthly = within(group).getByRole('button', { name: 'Monthly' })
    const annual = within(group).getByRole('button', { name: /Annually/ })
    expect(monthly).toHaveAttribute('aria-pressed', 'true')
    expect(annual).toHaveAttribute('aria-pressed', 'false')
    expect(annual).toHaveTextContent('Save 20%')

    const starter = getPlanCard('starter')
    expect(within(starter).getByText('$89')).toBeInTheDocument()
    expect(within(starter).getByText('/ month')).toBeInTheDocument()

    const growth = getPlanCard('growth')
    expect(within(growth).getByText('Most Popular')).toBeInTheDocument()
    expect(within(growth).getByText('$119')).toBeInTheDocument()

    const professional = getPlanCard('professional')
    expect(within(professional).getByText('$200')).toBeInTheDocument()

    const enterprise = getPlanCard('enterprise')
    expect(within(enterprise).getByText("Let's discuss your requirements.")).toBeInTheDocument()
    expect(within(enterprise).getByRole('link', { name: 'Contact Us' })).toHaveAttribute(
      'href',
      '/contact',
    )

    for (const id of ['starter', 'growth', 'professional']) {
      expect(
        within(getPlanCard(id)).getByRole('link', { name: 'Start Free Trial' }),
      ).toHaveAttribute('href', '/register')
    }
    expect(screen.queryByText(/billed annually/i)).not.toBeInTheDocument()
  })

  it('updates every standard plan and calculation when annual billing is selected', async () => {
    const user = userEvent.setup()
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    const group = screen.getByRole('group', { name: 'Billing interval' })
    await user.click(within(group).getByRole('button', { name: /Annually/ }))

    expect(within(group).getByRole('button', { name: /Annually/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(group).getByRole('button', { name: 'Monthly' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    const starter = getPlanCard('starter')
    expect(within(starter).getByText('$854.40')).toBeInTheDocument()
    expect(within(starter).getByText('/ year')).toBeInTheDocument()
    expect(
      within(starter).getByText(/Equivalent to \$71\.20\/month, billed annually\./),
    ).toBeInTheDocument()
    expect(within(starter).getByText(/Save 20% with annual billing\./)).toBeInTheDocument()

    const growth = getPlanCard('growth')
    expect(within(growth).getByText('$1,142.40')).toBeInTheDocument()
    expect(
      within(growth).getByText(/Equivalent to \$95\.20\/month, billed annually\./),
    ).toBeInTheDocument()

    const professional = getPlanCard('professional')
    expect(within(professional).getByText('$1,920')).toBeInTheDocument()
    expect(
      within(professional).getByText(/Equivalent to \$160\.00\/month, billed annually\./),
    ).toBeInTheDocument()

    // Old monthly amounts are gone from the cards while annual is selected.
    expect(within(starter).queryByText('$89')).not.toBeInTheDocument()
    expect(within(growth).queryByText('$119')).not.toBeInTheDocument()
    expect(within(professional).queryByText('$200')).not.toBeInTheDocument()

    // Enterprise remains custom.
    const enterprise = getPlanCard('enterprise')
    expect(within(enterprise).getByText("Let's discuss your requirements.")).toBeInTheDocument()
    expect(within(enterprise).queryByText(/\/ year/)).not.toBeInTheDocument()

    // Switching back to monthly restores the monthly amounts and removes annual labels.
    await user.click(within(group).getByRole('button', { name: 'Monthly' }))
    expect(within(starter).getByText('$89')).toBeInTheDocument()
    expect(within(starter).getByText('/ month')).toBeInTheDocument()
    expect(within(starter).queryByText(/billed annually/i)).not.toBeInTheDocument()
  })

  it('keeps plan card allowances consistent with the comparison table data', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    const starter = getPlanCard('starter')
    expect(within(starter).getByText('Up to 1 internal team member.')).toBeInTheDocument()
    expect(within(starter).getByText('Up to 25 active clients.')).toBeInTheDocument()
    expect(within(starter).getByText('5 GB document storage.')).toBeInTheDocument()

    const growth = getPlanCard('growth')
    expect(within(growth).getByText('Up to 3 internal team members.')).toBeInTheDocument()
    expect(within(growth).getByText('Up to 100 active clients.')).toBeInTheDocument()
    expect(within(growth).getByText('25 GB document storage.')).toBeInTheDocument()

    const professional = getPlanCard('professional')
    expect(within(professional).getByText('Up to 5 internal team members.')).toBeInTheDocument()
    expect(within(professional).getByText('Up to 300 active clients.')).toBeInTheDocument()
    expect(within(professional).getByText('100 GB document storage.')).toBeInTheDocument()
  })
})

describe('plan comparison table', () => {
  it('renders a semantic desktop table with consistent plan columns and values', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    const desktop = screen.getByTestId('comparison-desktop')
    const table = within(desktop).getByRole('table')
    expect(within(table).getByText('Plan capacity')).toBeInTheDocument()
    expect(within(table).getByText('Firm operations')).toBeInTheDocument()
    expect(within(table).getByText('Additional capabilities')).toBeInTheDocument()

    for (const planName of ['Starter', 'Growth', 'Professional']) {
      expect(
        within(table).getByRole('columnheader', { name: new RegExp(planName) }),
      ).toBeInTheDocument()
    }

    const teamRow = within(table)
      .getByRole('rowheader', { name: 'Internal team members' })
      .closest('tr') as HTMLElement
    expect(within(teamRow).getByText('1')).toBeInTheDocument()
    expect(within(teamRow).getByText('3')).toBeInTheDocument()
    expect(within(teamRow).getByText('5')).toBeInTheDocument()

    const storageRow = within(table)
      .getByRole('rowheader', { name: 'Document storage' })
      .closest('tr') as HTMLElement
    expect(within(storageRow).getByText('5 GB')).toBeInTheDocument()
    expect(within(storageRow).getByText('25 GB')).toBeInTheDocument()
    expect(within(storageRow).getByText('100 GB')).toBeInTheDocument()

    const automationRow = within(table)
      .getByRole('rowheader', { name: 'Workflow automation' })
      .closest('tr') as HTMLElement
    expect(within(automationRow).getAllByText('Included')).toHaveLength(2)
    expect(within(automationRow).getByText('Not included')).toBeInTheDocument()
  })

  it('provides collapsible comparison categories with plan names on mobile', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    const mobile = screen.getByTestId('comparison-mobile')
    const categories = mobile.querySelectorAll('details')
    expect(categories).toHaveLength(3)
    expect(
      Array.from(categories).map((category) =>
        category.querySelector('summary')?.textContent?.trim(),
      ),
    ).toEqual(['Plan capacity', 'Firm operations', 'Additional capabilities'])
    for (const category of Array.from(categories)) {
      expect(category.hasAttribute('open')).toBe(true)
    }
    for (const planName of ['Starter', 'Growth', 'Professional']) {
      expect(within(mobile).getAllByText(planName).length).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('pricing explanations, recommendations, and FAQ', () => {
  it('renders recommendation panels and working CTAs', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    for (const [label, href] of [
      ['Choose Starter', '/register'],
      ['Choose Growth', '/register'],
      ['Choose Professional', '/register'],
    ] as const) {
      expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href)
    }
    expect(screen.getByRole('link', { name: 'Explore the Product' })).toHaveAttribute(
      'href',
      '/product',
    )
    expect(screen.getByRole('link', { name: /Explore the live demo first/ })).toHaveAttribute(
      'href',
      '/demo',
    )
  })

  it('ends with the final CTA, reassurance, and pricing notes without unsupported checkout claims', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    const finalCta = document.getElementById('final-cta') as HTMLElement
    expect(within(finalCta).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )
    expect(within(finalCta).getByRole('link', { name: 'Start Free Trial' })).toHaveAttribute(
      'href',
      '/register',
    )
    expect(
      within(finalCta).getByText('No registration is required to explore the live demo.'),
    ).toBeInTheDocument()

    const notes = document.getElementById('pricing-notes') as HTMLElement
    expect(notes).toHaveTextContent('All prices are displayed in USD.')
    expect(notes).toHaveTextContent(
      'Annual billing is charged once per year at the displayed annual price.',
    )
    expect(document.body.textContent).not.toMatch(/presented during checkout/i)
  })

  it('keeps the approved commercial catalog free of conflicting price lists or payment claims', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(/\bScale\b/)
    expect(text).not.toMatch(/two months free/i)
    expect(text).not.toMatch(/stripe|checkout session|payment provider/i)
    expect(text).not.toMatch(/presented during checkout/i)
  })

  it('renders all approved pricing questions and supports keyboard single-open interaction', async () => {
    const user = userEvent.setup()
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    const faq = document.getElementById('faq') as HTMLElement
    expect(PRICING_FAQS).toHaveLength(12)
    for (const item of PRICING_FAQS) {
      expect(within(faq).getByRole('button', { name: item.question })).toBeInTheDocument()
    }

    const first = within(faq).getByRole('button', { name: 'Is FirmFlow priced in USD?' })
    expect(first).toHaveAttribute('aria-expanded', 'false')

    first.focus()
    await user.keyboard('{Enter}')
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(faq).getByText(/public FirmFlow subscription prices are displayed in US dollars/i),
    ).toBeInTheDocument()

    const second = within(faq).getByRole('button', { name: 'Can I pay monthly or annually?' })
    second.focus()
    await user.keyboard(' ')
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(within(faq).getByText(/Annual subscriptions receive 20% off/)).toBeInTheDocument()
  })

  it('uses the shared public header and footer with all main links having destinations', async () => {
    renderApp('/pricing')
    await screen.findByRole('heading', { level: 1 })

    expect(screen.getByRole('banner')).toBeInTheDocument()
    const footer = screen.getByRole('contentinfo')
    for (const label of ['Product', 'Solutions', 'Pricing', 'Contact', 'Explore Live Demo']) {
      expect(within(footer).getByRole('link', { name: label })).toBeInTheDocument()
    }
    for (const link of Array.from(document.querySelectorAll('main a'))) {
      expect(link.getAttribute('href')).toBeTruthy()
    }
  })
})
