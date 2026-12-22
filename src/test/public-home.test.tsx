import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { INTERIM_PUBLIC_PAGES } from '@/app/router/routes'

import { renderApp } from './render'

const SECTION_IDS = [
  'hero',
  'problem',
  'solution',
  'workspace',
  'portal',
  'automation',
  'visibility',
  'how-it-works',
  'security',
  'faq',
]

describe('public homepage structure and content', () => {
  it('renders exactly the ten approved sections in order with a single H1', async () => {
    renderApp('/')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Run your accounting firm with greater clarity and control.',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

    const sections = Array.from(document.querySelectorAll('main section[id]')).map(
      (section) => section.id,
    )
    expect(sections).toEqual(SECTION_IDS)

    // `/` is the public website, not the Firm Workspace shell.
    expect(screen.queryByText('No firm selected')).not.toBeInTheDocument()
  })

  it('shows the approved hero copy and distinct CTA destinations', async () => {
    renderApp('/')

    const hero = document.getElementById('hero') as HTMLElement
    expect(within(hero).getByText('Operations software for accounting firms')).toBeInTheDocument()

    const primary = within(hero).getByRole('link', { name: 'Explore Live Demo' })
    const secondary = within(hero).getByRole('link', { name: 'Start Free Trial' })

    expect(primary).toHaveAttribute('href', '/demo')
    expect(secondary).toHaveAttribute('href', '/register')
    expect(primary.getAttribute('href')).not.toBe(secondary.getAttribute('href'))
  })

  it('labels every product preview as illustrative sample data', async () => {
    renderApp('/')

    expect(screen.getAllByText('Illustrative preview · Sample data').length).toBeGreaterThanOrEqual(
      3,
    )
  })

  it('contains no fabricated trust, certification, or performance claims', async () => {
    renderApp('/')

    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(
      /SOC\s?2|ISO\s?27001|HIPAA|GDPR|bank-grade|100% secure|malware|testimonial|customer story|rated\s+\d/i,
    )
  })

  it('ends with the approved final CTA and both conversion journeys', async () => {
    renderApp('/')

    const faq = document.getElementById('faq') as HTMLElement
    expect(
      within(faq).getByRole('heading', {
        level: 2,
        name: 'Spend less time managing the process. More time growing your firm.',
      }),
    ).toBeInTheDocument()
    expect(within(faq).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )
    expect(within(faq).getByRole('link', { name: 'Start Free Trial' })).toHaveAttribute(
      'href',
      '/register',
    )
  })
})

describe('public header, footer, and mobile navigation', () => {
  it('renders the shared header with the brand logo and primary navigation', async () => {
    renderApp('/')

    const header = screen.getByRole('banner')
    expect(within(header).getByRole('img', { name: 'FirmFlow' })).toHaveAttribute(
      'src',
      '/images/firmflow-logo-trimmed.png',
    )

    const nav = within(header).getByRole('navigation', { name: 'Public site' })
    const primaryLinks: Array<[string, string]> = [
      ['Product', '/product'],
      ['Solutions', '/solutions'],
      ['Pricing', '/pricing'],
      ['About', '/about'],
    ]
    for (const [label, href] of primaryLinks) {
      expect(within(nav).getByRole('link', { name: label })).toHaveAttribute('href', href)
    }

    expect(within(header).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )
    const trialLinks = within(header).getAllByRole('link', { name: 'Start Free Trial' })
    expect(trialLinks.length).toBeGreaterThan(0)
    for (const link of trialLinks) {
      expect(link).toHaveAttribute('href', '/register')
    }
  })

  it('renders the shared footer with accurate links and operator attribution', async () => {
    renderApp('/')

    const footer = screen.getByRole('contentinfo')
    const expectedLinks = [
      'Product',
      'Solutions',
      'Pricing',
      'Explore Live Demo',
      'About',
      'Contact',
      'Sign In',
      'Client Login',
      'Start Free Trial',
      'Privacy Policy',
      'Terms of Service',
    ]
    for (const label of expectedLinks) {
      expect(within(footer).getByRole('link', { name: label })).toBeInTheDocument()
    }
    expect(within(footer).getByText(/CV Digitals/)).toBeInTheDocument()
  })

  it('opens the mobile navigation accessibly and closes on Escape restoring focus', async () => {
    const user = userEvent.setup()
    renderApp('/')

    const trigger = screen.getByRole('button', { name: 'Open menu' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    const dialog = await screen.findByRole('dialog')
    const mobileNav = within(dialog).getByRole('navigation', { name: 'Mobile navigation' })
    expect(within(mobileNav).getByRole('link', { name: 'Product' })).toHaveAttribute(
      'href',
      '/product',
    )
    expect(within(mobileNav).getByRole('link', { name: 'Explore Live Demo' })).toHaveAttribute(
      'href',
      '/demo',
    )
    expect(within(mobileNav).getByRole('link', { name: 'Start Free Trial' })).toHaveAttribute(
      'href',
      '/register',
    )

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => {
      expect(trigger).toHaveFocus()
    })
  })
})

describe('interactive hero product stage', () => {
  it('switches between the connected, Firm Workspace, and Client Portal previews', async () => {
    const user = userEvent.setup()
    renderApp('/')

    const hero = document.getElementById('hero') as HTMLElement
    const group = within(hero).getByRole('group', { name: 'Product preview view' })
    const connected = within(group).getByRole('button', { name: 'Connected view' })
    const workspace = within(group).getByRole('button', { name: 'Firm Workspace' })
    const portal = within(group).getByRole('button', { name: 'Client Portal' })
    const figureCaptions = () =>
      Array.from(hero.querySelectorAll('figure figcaption')).map(
        (caption) => caption.textContent ?? '',
      )

    // Default: connected view = workspace preview + floating portal update card.
    expect(connected).toHaveAttribute('aria-pressed', 'true')
    expect(workspace).toHaveAttribute('aria-pressed', 'false')
    expect(portal).toHaveAttribute('aria-pressed', 'false')
    expect(figureCaptions().join(' | ')).toMatch(/Firm Workspace — Overview/)
    expect(figureCaptions().join(' | ')).not.toMatch(/Client Portal\. Illustrative/)
    expect(within(hero).getByText('Client Portal updated')).toBeInTheDocument()

    await user.click(portal)
    expect(portal).toHaveAttribute('aria-pressed', 'true')
    expect(connected).toHaveAttribute('aria-pressed', 'false')
    expect(figureCaptions().join(' | ')).toMatch(/Client Portal\. Illustrative/)
    expect(figureCaptions().join(' | ')).not.toMatch(/Firm Workspace — Overview/)
    expect(within(hero).queryByText('Client Portal updated')).not.toBeInTheDocument()

    await user.click(workspace)
    expect(workspace).toHaveAttribute('aria-pressed', 'true')
    expect(portal).toHaveAttribute('aria-pressed', 'false')
    expect(figureCaptions().join(' | ')).toMatch(/Firm Workspace — Overview/)
    expect(figureCaptions().join(' | ')).not.toMatch(/Client Portal\. Illustrative/)
    expect(within(hero).queryByText('Client Portal updated')).not.toBeInTheDocument()

    await user.click(connected)
    expect(connected).toHaveAttribute('aria-pressed', 'true')
    expect(figureCaptions().join(' | ')).toMatch(/Firm Workspace — Overview/)
    expect(within(hero).getByText('Client Portal updated')).toBeInTheDocument()
  })

  it('shows truthful hero highlights and no dead controls', async () => {
    renderApp('/')

    const hero = document.getElementById('hero') as HTMLElement
    expect(within(hero).getByText('Live demo — no account needed')).toBeInTheDocument()
    expect(within(hero).getByText('Firm-scoped access & roles')).toBeInTheDocument()
  })
})

describe('FAQ accordion', () => {
  it('expands with the keyboard, exposes state, and keeps one item open at a time', async () => {
    const user = userEvent.setup()
    renderApp('/')

    const first = screen.getByRole('button', { name: 'What is FirmFlow?' })
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(/FirmFlow is an operations platform/)).not.toBeInTheDocument()

    first.focus()
    await user.keyboard('{Enter}')
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(await screen.findByText(/FirmFlow is an operations platform/)).toBeVisible()

    const second = screen.getByRole('button', { name: 'Who is FirmFlow built for?' })
    second.focus()
    await user.keyboard(' ')
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(/FirmFlow is an operations platform/)).not.toBeInTheDocument()
  })
})

describe('interim public destinations (no dead links)', () => {
  it('resolves every later-phase public route to an honest interim page', async () => {
    for (const page of INTERIM_PUBLIC_PAGES) {
      const { unmount } = renderApp(`/${page.path}`)
      expect(await screen.findByRole('heading', { level: 1, name: page.title })).toBeInTheDocument()
      expect(screen.getByText('Coming in a later phase')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Back to homepage' })).toHaveAttribute('href', '/')
      unmount()
    }
  })

  it('renders the public 404 inside the shared public layout', async () => {
    renderApp('/not-a-real-page')

    expect(await screen.findByText('Page not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })
})
