import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import {
  PRODUCT_DESCRIPTION,
  PRODUCT_FAQS,
  PRODUCT_TITLE,
} from '@/features/public-site/product/content'

import { renderApp } from './render'

const SECTION_IDS = [
  'hero',
  'connected-workspaces',
  'firm-workspace',
  'client-portal',
  'lead-management',
  'client-onboarding',
  'documents',
  'workflow-automation',
  'operational-visibility',
  'security',
  'faq',
  'final-cta',
]

describe('public product page structure and content', () => {
  it('renders exactly the twelve approved sections in order with a single H1', async () => {
    renderApp('/product')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Everything your accounting firm needs to stay organised, connected and in control.',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

    const sections = Array.from(document.querySelectorAll('main section[id]')).map(
      (section) => section.id,
    )
    expect(sections).toEqual(SECTION_IDS)

    // `/product` is now the real product page, not an interim placeholder.
    expect(screen.queryByText('Coming in a later phase')).not.toBeInTheDocument()
  })

  it('sets the page title, meta description, and active Product navigation link', async () => {
    renderApp('/product')
    await screen.findByRole('heading', { level: 1 })

    expect(document.title).toBe(PRODUCT_TITLE)
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      PRODUCT_DESCRIPTION,
    )

    const header = screen.getByRole('banner')
    const nav = within(header).getByRole('navigation', { name: 'Public site' })
    expect(within(nav).getByRole('link', { name: 'Product' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('implements the approved hero copy and distinct CTA destinations', async () => {
    renderApp('/product')

    const hero = document.getElementById('hero') as HTMLElement
    expect(within(hero).getByText(/introducing firmflow/i)).toBeInTheDocument()
    expect(
      within(hero).getByText(
        /FirmFlow brings your leads, client onboarding, documents, follow-ups and daily operations together in one connected platform\./,
      ),
    ).toBeInTheDocument()
    expect(
      within(hero).getByText(/The public demo uses illustrative sample data\./),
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

  it('links the connected-workspace panels to their sections via working anchors', async () => {
    renderApp('/product')

    const connected = document.getElementById('connected-workspaces') as HTMLElement
    const workspaceLink = within(connected).getByRole('link', { name: 'Explore Firm Workspace' })
    const portalLink = within(connected).getByRole('link', { name: 'Explore Client Portal' })

    expect(workspaceLink).toHaveAttribute('href', '#firm-workspace')
    expect(portalLink).toHaveAttribute('href', '#client-portal')
    expect(document.getElementById('firm-workspace')).toBeInTheDocument()
    expect(document.getElementById('client-portal')).toBeInTheDocument()
  })

  it('renders the approved section headings and key content', async () => {
    renderApp('/product')

    const expectedHeadings = [
      'Your team has a workspace. Your clients have a portal. Everything works together.',
      'Give your team one place to manage the work behind every client relationship.',
      'Give every client a clearer way to work with your firm.',
      'Know where every opportunity stands and what should happen next.',
      'Turn new client onboarding into a clear, manageable process.',
      'Know which documents have arrived, which are outstanding and what needs attention.',
      'Make follow-ups and recurring operational activities easier to manage.',
      "Understand what is happening across your firm's operations.",
      'The right people should see the right information.',
      'A few things worth knowing about FirmFlow.',
      "Bring your firm's operations and client experience together.",
    ]
    for (const heading of expectedHeadings) {
      expect(screen.getByRole('heading', { level: 2, name: heading })).toBeInTheDocument()
    }

    expect(screen.getByText('Keep every opportunity organised.')).toBeInTheDocument()
    expect(screen.getByText('Make getting started more organised.')).toBeInTheDocument()
    expect(screen.getByText('Create document requests')).toBeInTheDocument()
    expect(screen.getByText('Follow-up visibility')).toBeInTheDocument()
    expect(screen.getByText('Separate workspaces')).toBeInTheDocument()
    expect(document.getElementById('lead-management')).toHaveTextContent('New enquiry')
    expect(document.getElementById('lead-management')).toHaveTextContent('Converted')
  })

  it('labels every illustrative product preview as sample data', async () => {
    renderApp('/product')

    const labels = screen.getAllByText('Illustrative preview · Sample data')
    expect(labels.length).toBeGreaterThanOrEqual(8)
    for (const label of labels) {
      const figure = label.closest('figure')
      expect(figure?.querySelector('figcaption')?.textContent).toMatch(/fictional sample data/i)
    }
  })

  it('contains no fabricated trust, certification, performance, or unsupported feature claims', async () => {
    renderApp('/product')

    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(
      /SOC\s?2|ISO\s?27001|HIPAA|GDPR|certified|bank-grade|end-to-end encryption|100% secure|malware|testimonial|customer story|trusted by\s+\d|rated\s+\d|AI-powered|automatic email|third-party integration|workflow builder/i,
    )
  })

  it('ends with the approved final conversion CTA and reassurance', async () => {
    renderApp('/product')

    const finalCta = document.getElementById('final-cta') as HTMLElement
    expect(within(finalCta).getByText(/a better way to run your firm/i)).toBeInTheDocument()
    expect(within(finalCta).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )
    expect(within(finalCta).getByRole('link', { name: 'View Pricing' })).toHaveAttribute(
      'href',
      '/pricing',
    )
    expect(
      within(finalCta).getByText('No registration is required to explore the live demo.'),
    ).toBeInTheDocument()
  })

  it('uses the shared public header and footer with working destinations', async () => {
    renderApp('/product')

    expect(screen.getByRole('banner')).toBeInTheDocument()
    const footer = screen.getByRole('contentinfo')
    for (const label of ['Product', 'Solutions', 'Pricing', 'Contact', 'Explore Live Demo']) {
      expect(within(footer).getByRole('link', { name: label })).toBeInTheDocument()
    }
  })
})

describe('product page FAQ accordion', () => {
  it('renders all approved questions and supports keyboard single-open interaction', async () => {
    const user = userEvent.setup()
    renderApp('/product')
    await screen.findByRole('heading', { level: 1 })

    const faq = document.getElementById('faq') as HTMLElement
    expect(PRODUCT_FAQS).toHaveLength(10)
    for (const item of PRODUCT_FAQS) {
      expect(within(faq).getByRole('button', { name: item.question })).toBeInTheDocument()
    }

    const first = within(faq).getByRole('button', { name: 'What is FirmFlow?' })
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(within(faq).queryByText(/FirmFlow is an operational platform/)).not.toBeInTheDocument()

    first.focus()
    await user.keyboard('{Enter}')
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(within(faq).getByText(/FirmFlow is an operational platform/)).toBeInTheDocument()

    const second = within(faq).getByRole('button', { name: 'Who is FirmFlow designed for?' })
    second.focus()
    await user.keyboard(' ')
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(within(faq).queryByText(/FirmFlow is an operational platform/)).not.toBeInTheDocument()
  })
})
