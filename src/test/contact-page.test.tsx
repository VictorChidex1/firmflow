import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderApp } from './render'

vi.mock('@/features/public-site/contact/contactService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/public-site/contact/contactService')>()
  return { ...actual, submitContactEnquiry: vi.fn() }
})

import { submitContactEnquiry } from '@/features/public-site/contact/contactService'

const mockedSubmit = vi.mocked(submitContactEnquiry)

beforeEach(() => {
  mockedSubmit.mockReset()
})

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Name/), 'Avery Synthetic')
  await user.type(screen.getByLabelText(/^Work email/), 'avery@example.invalid')
  await user.type(screen.getByLabelText(/^Firm or company/), 'Northwind Demo')
  await user.selectOptions(screen.getByLabelText(/^Enquiry type/), 'product')
  await user.type(
    screen.getByLabelText(/^Message/),
    'Synthetic question about onboarding workflows.',
  )
}

describe('public contact page', () => {
  it('renders the contact page with the accessible form and privacy note', async () => {
    renderApp('/contact')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Talk to the team behind FirmFlow' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByLabelText(/^Name/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Work email/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Message/)).toBeInTheDocument()
    expect(screen.getByText(/do not include confidential client information/i)).toBeInTheDocument()
  })

  it('validates required fields and email format before submitting', async () => {
    const user = userEvent.setup()
    renderApp('/contact')

    await user.click(await screen.findByRole('button', { name: 'Send message' }))

    expect(screen.getByText('Enter your name.')).toBeInTheDocument()
    expect(screen.getByText('Enter your work email.')).toBeInTheDocument()
    expect(screen.getByText(/Tell us a little more/)).toBeInTheDocument()
    expect(mockedSubmit).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/^Name/), 'Avery Synthetic')
    await user.type(screen.getByLabelText(/^Work email/), 'not-an-email')
    await user.type(screen.getByLabelText(/^Message/), 'A long enough synthetic message.')
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(mockedSubmit).not.toHaveBeenCalled()
  })

  it('submits a valid enquiry, shows success only after confirmation, and resets', async () => {
    const user = userEvent.setup()
    mockedSubmit.mockResolvedValue({ id: 'message-1' })
    renderApp('/contact')

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByText('Enquiry received')).toBeInTheDocument()
    expect(mockedSubmit).toHaveBeenCalledTimes(1)
    expect(mockedSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Avery Synthetic',
        workEmail: 'avery@example.invalid',
        firmName: 'Northwind Demo',
        enquiryType: 'product',
        hp: '',
      }),
    )

    await user.click(screen.getByRole('button', { name: 'Send another message' }))
    expect(screen.getByLabelText(/^Name/)).toHaveValue('')
  })

  it('prevents duplicate submissions while a request is pending', async () => {
    const user = userEvent.setup()
    let resolveSubmit: (value: { id: string }) => void = () => {}
    mockedSubmit.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve
        }),
    )
    renderApp('/contact')

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    const pendingButton = await screen.findByRole('button', { name: /Sending…/ })
    expect(pendingButton).toBeDisabled()
    await user.click(pendingButton)
    expect(mockedSubmit).toHaveBeenCalledTimes(1)

    resolveSubmit({ id: 'message-2' })
    expect(await screen.findByText('Enquiry received')).toBeInTheDocument()
  })

  it('preserves entered values and shows a safe error when submission fails', async () => {
    const user = userEvent.setup()
    mockedSubmit.mockRejectedValueOnce({ code: 'functions/resource-exhausted' })
    renderApp('/contact')

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByText(/Too many messages were sent recently/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Avery Synthetic')
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled()
    expect(screen.queryByText('Enquiry received')).not.toBeInTheDocument()
  })

  it('blocks submissions when the hidden honeypot field is filled', async () => {
    const user = userEvent.setup()
    renderApp('/contact')

    await fillValidForm(user)
    const honeypot = document.getElementById('contact-hp') as HTMLInputElement
    fireEvent.change(honeypot, { target: { value: 'spam-bot-value' } })
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(mockedSubmit).not.toHaveBeenCalled()
    expect(screen.queryByText('Enquiry received')).not.toBeInTheDocument()
  })
})

describe('contact page meta', () => {
  it('sets the page title and keeps the form inside the shared public layout', async () => {
    renderApp('/contact')
    await screen.findByRole('heading', { level: 1 })

    expect(document.title).toBe('Contact — FirmFlow')
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: 'Contact' })).toHaveAttribute(
      'href',
      '/contact',
    )
  })
})
