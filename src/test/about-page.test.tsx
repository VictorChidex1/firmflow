import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ABOUT_DESCRIPTION, ABOUT_TITLE } from '@/features/public-site/about/content'

import { renderApp } from './render'

const SECTION_IDS = [
  'hero',
  'why-firmflow',
  'vision',
  'what-building',
  'philosophy',
  'who-we-serve',
  'cv-digitals',
  'principles',
  'future-vision',
  'final-cta',
]

function section(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement
}

describe('public about page structure and metadata', () => {
  it('renders exactly the ten approved sections in order with a single H1', async () => {
    renderApp('/about')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: "We're building a better way for accounting firms to run their operations.",
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

    const sections = Array.from(document.querySelectorAll('main section[id]')).map(
      (element) => element.id,
    )
    expect(sections).toEqual(SECTION_IDS)

    expect(screen.queryByText('Coming in a later phase')).not.toBeInTheDocument()
  })

  it('sets the title, meta description, and active About navigation link', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    expect(document.title).toBe(ABOUT_TITLE)
    expect(document.title).toBe('About FirmFlow | Built by CV Digitals')
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      ABOUT_DESCRIPTION,
    )

    const header = screen.getByRole('banner')
    const nav = within(header).getByRole('navigation', { name: 'Public site' })
    expect(within(nav).getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('about hero', () => {
  it('implements the approved copy, CTAs and connected-workspace visual', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const hero = section('hero')
    expect(within(hero).getByText('About FirmFlow')).toBeInTheDocument()
    expect(
      within(hero).getByText(
        /FirmFlow was created around a simple idea: accounting and bookkeeping firms deserve better tools for managing the operational work that happens around every client relationship\./,
      ),
    ).toBeInTheDocument()
    expect(
      within(hero).getByText(
        /From managing enquiries and onboarding new clients to collecting documents and coordinating daily activities, FirmFlow brings these processes into one connected environment\./,
      ),
    ).toBeInTheDocument()
    expect(
      within(hero).getByText(
        'Built by CV Digitals for the people behind accounting and bookkeeping firms.',
      ),
    ).toBeInTheDocument()

    expect(within(hero).getByRole('link', { name: 'Explore the Product' })).toHaveAttribute(
      'href',
      '/product',
    )
    expect(within(hero).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )

    // Hero visual labels both connected previews as illustrative sample data.
    expect(within(hero).getAllByText('Illustrative preview · Sample data')).toHaveLength(2)
    expect(within(hero).getByRole('img', { name: 'FirmFlow' })).toBeInTheDocument()
    expect(within(hero).getByText('Firm Workspace')).toBeInTheDocument()
    expect(within(hero).getByText('Client Portal')).toBeInTheDocument()
  })
})

describe('about narrative sections', () => {
  it('explains why FirmFlow exists and the problem it addresses', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const why = section('why-firmflow')
    expect(
      within(why).getByRole('heading', {
        level: 2,
        name: 'Running an accounting firm involves more than accounting.',
      }),
    ).toBeInTheDocument()
    expect(
      within(why).getByText(
        /Behind every client relationship is a collection of operational activities\./,
      ),
    ).toBeInTheDocument()
    expect(
      within(why).getByText(
        /scattered across spreadsheets, inboxes, messages and disconnected tools\./,
      ),
    ).toBeInTheDocument()
    expect(
      within(why).getByText(
        "The problem isn't always the work itself. Sometimes, it's everything required to organise the work.",
      ),
    ).toBeInTheDocument()
    expect(
      within(why).getByRole('img', {
        name: /leads, client information, document requests, follow-ups and tasks come together in one organised Firm Workspace\./i,
      }),
    ).toBeInTheDocument()
  })

  it('presents the vision and its three connected statements', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const vision = section('vision')
    expect(
      within(vision).getByRole('heading', {
        level: 2,
        name: 'A more organised firm. A more connected client experience.',
      }),
    ).toBeInTheDocument()
    expect(
      within(vision).getByText(
        /That is why FirmFlow connects an internal Firm Workspace with a dedicated Client Portal\./,
      ),
    ).toBeInTheDocument()
    for (const title of ['For the firm', 'For the team', 'For the client']) {
      expect(within(vision).getByRole('heading', { level: 3, name: title })).toBeInTheDocument()
    }
    expect(
      within(vision).getByText(
        'Better visibility into responsibilities, activities and outstanding requirements.',
      ),
    ).toBeInTheDocument()
  })

  it('shows the two connected experiences with capabilities and access separation', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const building = section('what-building')
    expect(
      within(building).getByRole('heading', {
        level: 2,
        name: 'One platform. Two connected experiences.',
      }),
    ).toBeInTheDocument()
    expect(within(building).getByText('Experience 01 — Firm Workspace')).toBeInTheDocument()
    expect(within(building).getByText('Experience 02 — Client Portal')).toBeInTheDocument()
    expect(
      within(building).getByRole('heading', {
        level: 3,
        name: 'A workspace for the people running the firm.',
      }),
    ).toBeInTheDocument()
    expect(
      within(building).getByRole('heading', {
        level: 3,
        name: 'A dedicated experience for the people you serve.',
      }),
    ).toBeInTheDocument()

    for (const capability of [
      'Lead and prospect management.',
      'Client records.',
      'Client onboarding.',
      'Document request management.',
      'Tasks and follow-up visibility.',
      'Team coordination.',
      'Operational overview.',
      'Dedicated client access.',
      'Onboarding requirements.',
      'Document submission.',
      'Document request visibility.',
      'Onboarding progress.',
      'Access to information shared by the firm.',
    ]) {
      expect(within(building).getByText(capability)).toBeInTheDocument()
    }

    expect(
      within(building).getByText(
        "Clients do not gain access to the firm's internal Firm Workspace.",
      ),
    ).toBeInTheDocument()
    expect(within(building).getAllByText('Illustrative preview · Sample data')).toHaveLength(2)

    expect(within(building).getByRole('link', { name: 'Explore the Product' })).toHaveAttribute(
      'href',
      '/product',
    )
    expect(
      within(building).getByRole('link', { name: 'Discover the Client Portal' }),
    ).toHaveAttribute('href', '/product#client-portal')
  })

  it('states the product philosophy and four numbered principles', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const philosophy = section('philosophy')
    expect(
      within(philosophy).getByRole('heading', {
        level: 2,
        name: 'We believe useful software should make work clearer, not more complicated.',
      }),
    ).toBeInTheDocument()
    expect(
      within(philosophy).getByRole('img', {
        name: /understand the problem, structure the workflow, build with care\./i,
      }),
    ).toBeInTheDocument()
    for (const title of [
      'Start with the problem',
      'Design around real workflows',
      'Make complexity manageable',
      'Build for reliability',
    ]) {
      expect(within(philosophy).getByRole('heading', { level: 3, name: title })).toBeInTheDocument()
    }
    expect(within(philosophy).getByText('01')).toBeInTheDocument()
    expect(within(philosophy).getByText('04')).toBeInTheDocument()
  })

  it('describes the three audiences without inventing customer claims', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const audience = section('who-we-serve')
    expect(
      within(audience).getByRole('heading', {
        level: 2,
        name: 'Built for the firms behind important client work.',
      }),
    ).toBeInTheDocument()
    for (const title of [
      'Bookkeeping firms',
      'Accounting practices',
      'Growing professional teams',
    ]) {
      expect(within(audience).getByRole('heading', { level: 3, name: title })).toBeInTheDocument()
    }
    expect(
      within(audience).getByText(
        /Our focus is not to replace the professional expertise accounting firms provide\. It is to help organise the operational work that supports it\./,
      ),
    ).toBeInTheDocument()
  })

  it('presents CV Digitals as the company behind FirmFlow without an unverified CTA', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const company = section('cv-digitals')
    expect(
      within(company).getByRole('heading', {
        level: 2,
        name: 'FirmFlow is a product of CV Digitals.',
      }),
    ).toBeInTheDocument()
    expect(
      within(company).getByText('CV Digitals is the software development company behind FirmFlow.'),
    ).toBeInTheDocument()
    expect(
      within(company).getByText(
        /We don't believe in building software simply because a feature can be built\. We believe in understanding the problem that feature is supposed to solve\./,
      ),
    ).toBeInTheDocument()
    expect(within(company).getByRole('img', { name: 'FirmFlow' })).toBeInTheDocument()
    expect(within(company).queryByRole('link', { name: /explore cv digitals/i })).toBeNull()
  })

  it('lists the six guiding principles', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const principles = section('principles')
    expect(
      within(principles).getByRole('heading', {
        level: 2,
        name: 'The principles behind every product decision.',
      }),
    ).toBeInTheDocument()
    for (const title of [
      'Practicality over unnecessary complexity',
      'Clarity over clutter',
      'Connected experiences',
      'Security as a design responsibility',
      'Continuous improvement',
      'Business value over feature volume',
    ]) {
      expect(within(principles).getByRole('heading', { level: 3, name: title })).toBeInTheDocument()
    }
    expect(within(principles).getByText('Principle 01')).toBeInTheDocument()
    expect(within(principles).getByText('Principle 06')).toBeInTheDocument()
  })

  it('closes with the forward-looking direction and final CTA destinations', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const future = section('future-vision')
    expect(
      within(future).getByRole('heading', {
        level: 2,
        name: "We're building towards a more connected way for firms and clients to work together.",
      }),
    ).toBeInTheDocument()
    for (const title of [
      'Better operational coordination',
      'Better client experiences',
      'Better connected workflows',
    ]) {
      expect(within(future).getByRole('heading', { level: 3, name: title })).toBeInTheDocument()
    }
    expect(
      within(future).getByRole('img', { name: /Firm Workspace and Client Portal connected/i }),
    ).toBeInTheDocument()
    expect(
      within(future).getByText(/We are not building another dashboard for firms to look at\./),
    ).toBeInTheDocument()

    const finalCta = section('final-cta')
    expect(
      within(finalCta).getByRole('heading', {
        level: 2,
        name: 'See what a more organised way of running your firm could look like.',
      }),
    ).toBeInTheDocument()
    expect(within(finalCta).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )
    expect(within(finalCta).getByRole('link', { name: 'View Pricing' })).toHaveAttribute(
      'href',
      '/pricing',
    )
    expect(
      within(finalCta).getByText(
        'Explore the live demo without creating an account. Sample data only.',
      ),
    ).toBeInTheDocument()
  })
})

describe('about navigation, links and claim integrity', () => {
  it('uses the shared header and footer and gives every main link a destination', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    expect(screen.getByRole('banner')).toBeInTheDocument()
    const footer = screen.getByRole('contentinfo')
    for (const label of ['Product', 'Solutions', 'Pricing', 'Contact', 'Explore Live Demo']) {
      expect(within(footer).getByRole('link', { name: label })).toBeInTheDocument()
    }

    const links = Array.from(document.querySelectorAll('main a'))
    expect(links.length).toBeGreaterThanOrEqual(5)
    for (const link of links) {
      expect(link.getAttribute('href')).toBeTruthy()
    }

    expect(screen.getByRole('link', { name: 'Discover the Client Portal' })).toHaveAttribute(
      'href',
      '/product#client-portal',
    )
  })

  it('does not invent traction, awards, offices, team bios or certifications', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1 })

    const text = (document.querySelector('main')?.textContent ?? '').toLowerCase()
    const bannedClaims = [
      /founded in/,
      /our team/,
      /meet the team/,
      /founder/,
      /headquarters/,
      /office locations?/,
      /awards?/,
      /testimonials?/,
      /trusted by/,
      /certified/,
      /soc\s?2/,
      /iso\s?27001/,
      /customers? around the world/,
      /rated \d/,
    ]
    for (const pattern of bannedClaims) {
      expect(text).not.toMatch(pattern)
    }
  })
})
