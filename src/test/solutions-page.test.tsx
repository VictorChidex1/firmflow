import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import {
  SOLUTIONS_DESCRIPTION,
  SOLUTIONS_FAQS,
  SOLUTIONS_TITLE,
} from '@/features/public-site/solutions/content'

import { renderApp } from './render'

const SECTION_IDS = [
  'hero',
  'challenges',
  'bookkeeping',
  'accounting',
  'client-lifecycle',
  'document-collection',
  'team-operations',
  'client-experience',
  'connected-workflow',
  'faq-cta',
]

describe('public solutions page structure and content', () => {
  it('renders exactly the ten approved sections in order with a single H1', async () => {
    renderApp('/solutions')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Run a more organised firm, from the first enquiry to every client interaction.',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

    const sections = Array.from(document.querySelectorAll('main section[id]')).map(
      (section) => section.id,
    )
    expect(sections).toEqual(SECTION_IDS)

    // `/solutions` is now the real solutions page, not an interim placeholder.
    expect(screen.queryByText('Coming in a later phase')).not.toBeInTheDocument()
  })

  it('sets the page title, meta description, and active Solutions navigation link', async () => {
    renderApp('/solutions')
    await screen.findByRole('heading', { level: 1 })

    expect(document.title).toBe(SOLUTIONS_TITLE)
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      SOLUTIONS_DESCRIPTION,
    )

    const header = screen.getByRole('banner')
    const nav = within(header).getByRole('navigation', { name: 'Public site' })
    expect(within(nav).getByRole('link', { name: 'Solutions' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('implements the approved hero copy and distinct CTA destinations', async () => {
    renderApp('/solutions')

    const hero = document.getElementById('hero') as HTMLElement
    expect(within(hero).getByText(/built for accounting & bookkeeping firms/i)).toBeInTheDocument()
    expect(
      within(hero).getByText(
        /FirmFlow brings these activities into one connected operational platform, giving your team a clearer way to work and your clients a better experience\./,
      ),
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
    expect(within(hero).getByRole('link', { name: 'View Pricing' })).toHaveAttribute(
      'href',
      '/pricing',
    )
  })

  it('renders the approved section headings and key content for every section', async () => {
    renderApp('/solutions')

    const expectedHeadings = [
      'Your client work is important. But managing everything around it takes time too.',
      'Keep client information, document requests and recurring service activities organised.',
      'Create a clearer operational process around every client relationship.',
      'Connect the stages of your client relationships in one operational workflow.',
      'Make it easier to know what you need, what has arrived and what is still outstanding.',
      'Give your team a clearer picture of the work that needs attention.',
      'Make working with your firm clearer and more organised for your clients.',
      'Bring your operational processes into one connected environment.',
      'Questions about using FirmFlow in your firm?',
      'Your firm deserves a more organised way to work.',
    ]
    for (const heading of expectedHeadings) {
      expect(screen.getByRole('heading', { level: 2, name: heading })).toBeInTheDocument()
    }

    // Challenges
    expect(screen.getByText('Leads are difficult to track')).toBeInTheDocument()
    expect(screen.getByText('Daily responsibilities become harder to oversee')).toBeInTheDocument()
    expect(
      screen.getByText(
        'The challenge is not simply having too many tasks. It is having too many important activities without one clear operational process connecting them.',
      ),
    ).toBeInTheDocument()

    // Practice-specific solution areas and value statements
    expect(screen.getByText('Consistent client onboarding')).toBeInTheDocument()
    expect(screen.getByText('Prospect and lead organisation')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Spend less time trying to remember where information is and more time keeping client work organised.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Create a more organised process for managing the operational work that supports your accounting services.',
      ),
    ).toBeInTheDocument()

    // Lifecycle, documents, team, client experience and connected layers
    // (lifecycle stages render for both desktop and mobile layouts)
    expect(screen.getAllByText('Attract and organise prospects').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Coordinate ongoing activities').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Firm Workspace experience')).toBeInTheDocument()
    expect(screen.getByText('Client Portal experience')).toBeInTheDocument()
    expect(screen.getByText('Clear responsibilities')).toBeInTheDocument()
    expect(screen.getByText('A dedicated place to work with your firm')).toBeInTheDocument()
    expect(screen.getByText('Your internal operations')).toBeInTheDocument()
    expect(screen.getByText('Your operational oversight')).toBeInTheDocument()
    expect(
      screen.getByText(
        /FirmFlow complements the accounting and bookkeeping tools your firm already uses\./,
      ),
    ).toBeInTheDocument()

    // Document statuses shown in the illustrative split preview
    for (const status of ['Requested', 'Submitted', 'Received', 'Needs attention']) {
      expect(
        Array.from(document.querySelectorAll('#document-collection *')).some(
          (el) => el.textContent?.trim() === status,
        ),
      ).toBe(true)
    }
  })

  it('provides internal links to Product, Contact and the shared footer destinations', async () => {
    renderApp('/solutions')

    const main = screen.getByRole('main')
    expect(
      within(main).getByRole('link', { name: 'Explore the full Product page' }),
    ).toHaveAttribute('href', '/product')
    expect(within(main).getByRole('link', { name: 'Contact us' })).toHaveAttribute(
      'href',
      '/contact',
    )

    const footer = screen.getByRole('contentinfo')
    for (const label of ['Product', 'Solutions', 'Pricing', 'Contact', 'Explore Live Demo']) {
      expect(within(footer).getByRole('link', { name: label })).toBeInTheDocument()
    }

    // Every link on the page has a real destination.
    for (const link of Array.from(document.querySelectorAll('main a'))) {
      expect(link.getAttribute('href')).toBeTruthy()
    }
  })

  it('labels every illustrative product preview as sample data', async () => {
    renderApp('/solutions')

    const labels = screen.getAllByText('Illustrative preview · Sample data')
    expect(labels.length).toBeGreaterThanOrEqual(9)
    for (const label of labels) {
      const figure = label.closest('figure')
      expect(figure?.querySelector('figcaption')?.textContent).toMatch(/fictional sample data/i)
    }
  })

  it('contains no fabricated trust, certification, performance, or unsupported feature claims', async () => {
    renderApp('/solutions')

    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(
      /SOC\s?2|ISO\s?27001|HIPAA|GDPR|certified|bank-grade|end-to-end encryption|100% secure|malware|testimonial|customer story|trusted by\s+\d|rated\s+\d|AI-powered|automatic(?:ally)? (?:sync|extract|verif)|guaranteed/i,
    )
  })

  it('ends with the approved final CTA and reassurance', async () => {
    renderApp('/solutions')

    const finalSection = document.getElementById('faq-cta') as HTMLElement
    expect(
      within(finalSection).getByText(/make your firm's operations work better/i),
    ).toBeInTheDocument()
    expect(within(finalSection).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )
    expect(within(finalSection).getByRole('link', { name: 'View Pricing' })).toHaveAttribute(
      'href',
      '/pricing',
    )
    expect(
      within(finalSection).getByText('Explore the live demo without creating an account.'),
    ).toBeInTheDocument()
  })
})

describe('solutions page FAQ accordion', () => {
  it('renders all approved questions and supports keyboard single-open interaction', async () => {
    const user = userEvent.setup()
    renderApp('/solutions')
    await screen.findByRole('heading', { level: 1 })

    const faq = document.getElementById('faq-cta') as HTMLElement
    expect(SOLUTIONS_FAQS).toHaveLength(10)
    for (const item of SOLUTIONS_FAQS) {
      expect(within(faq).getByRole('button', { name: item.question })).toBeInTheDocument()
    }

    const first = within(faq).getByRole('button', {
      name: 'Is FirmFlow designed for bookkeeping firms or accounting firms?',
    })
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(
      within(faq).queryByText(/FirmFlow is designed for both accounting and bookkeeping firms/),
    ).not.toBeInTheDocument()

    first.focus()
    await user.keyboard('{Enter}')
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(faq).getByText(/FirmFlow is designed for both accounting and bookkeeping firms/),
    ).toBeInTheDocument()

    const second = within(faq).getByRole('button', {
      name: "Can FirmFlow support my firm's existing workflow?",
    })
    second.focus()
    await user.keyboard(' ')
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(
      within(faq).queryByText(/FirmFlow is designed for both accounting and bookkeeping firms/),
    ).not.toBeInTheDocument()
  })
})
