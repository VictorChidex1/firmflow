import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { EnvBadge } from '@/components/common/EnvBadge'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { PermissionState } from '@/components/feedback/PermissionState'
import { FormField } from '@/components/forms/FormField'
import { DataTable, type DataTableColumn } from '@/components/tables/DataTable'
import { Input } from '@/components/ui/input'

import { syntheticLeads, type SyntheticLead } from './fixtures/synthetic'
import { renderWithProviders } from './render'

const leadColumns: DataTableColumn<SyntheticLead>[] = [
  { key: 'name', header: 'Name', cell: (lead) => lead.fullName },
  { key: 'company', header: 'Company', cell: (lead) => lead.companyName },
  { key: 'status', header: 'Status', cell: (lead) => <StatusBadge label={lead.status} /> },
]

describe('feedback and common components', () => {
  it('renders page headers with a level-one heading', () => {
    renderWithProviders(<PageHeader title="Clients" description="Client records." />)
    expect(screen.getByRole('heading', { level: 1, name: 'Clients' })).toBeInTheDocument()
    expect(screen.getByText('Client records.')).toBeInTheDocument()
  })

  it('renders an empty state with icon-free text and optional action', () => {
    renderWithProviders(
      <EmptyState
        title="No leads yet"
        description="Captured leads will appear here."
        action={<button type="button">Add lead</button>}
      />,
    )
    expect(screen.getByText('No leads yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add lead' })).toBeInTheDocument()
  })

  it('announces errors and wires the retry handler', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    renderWithProviders(<ErrorState description="Could not load records." onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load records.')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('renders a permission-denied state that is distinct from an empty state', () => {
    renderWithProviders(<PermissionState />)

    expect(screen.getByText("You don't have access to this information")).toBeInTheDocument()
    expect(screen.getByText(/Contact your firm administrator/)).toBeInTheDocument()
  })

  it('shows a visible environment badge for non-production only', () => {
    const { rerender, container } = renderWithProviders(<EnvBadge env="development" />)
    expect(screen.getByTestId('env-badge')).toHaveTextContent('Development')

    rerender(<EnvBadge env="staging" />)
    expect(screen.getByTestId('env-badge')).toHaveTextContent('Staging')

    rerender(<EnvBadge env="production" />)
    expect(container.querySelector('[data-testid="env-badge"]')).toBeNull()
  })

  it('always pairs a status tone with text', () => {
    renderWithProviders(<StatusBadge label="Overdue" tone="danger" />)
    expect(screen.getByText('Overdue')).toBeInTheDocument()
  })
})

describe('DataTable', () => {
  it('renders synthetic rows with an accessible caption', () => {
    renderWithProviders(
      <DataTable
        columns={leadColumns}
        rows={syntheticLeads}
        getRowKey={(lead) => lead.id}
        caption="Synthetic leads"
      />,
    )

    expect(screen.getByRole('table', { name: 'Synthetic leads' })).toBeInTheDocument()
    expect(screen.getByText('Avery Synthetic')).toBeInTheDocument()
    expect(screen.getByText('Jordan Sample')).toBeInTheDocument()
  })

  it('renders the empty state instead of a table when there are no rows', () => {
    renderWithProviders(
      <DataTable
        columns={leadColumns}
        rows={[]}
        getRowKey={(lead) => lead.id}
        caption="Synthetic leads"
        emptyState={<EmptyState title="No leads match" />}
      />,
    )

    expect(screen.getByText('No leads match')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows an error state with retry instead of rows', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    renderWithProviders(
      <DataTable
        columns={leadColumns}
        rows={syntheticLeads}
        getRowKey={(lead) => lead.id}
        caption="Synthetic leads"
        error="Could not load leads."
        onRetry={onRetry}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load leads.')
    expect(screen.queryByText('Avery Synthetic')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('shows loading rows without exposing stale data', () => {
    renderWithProviders(
      <DataTable
        columns={leadColumns}
        rows={syntheticLeads}
        getRowKey={(lead) => lead.id}
        caption="Synthetic leads"
        loading
      />,
    )

    expect(screen.getByRole('table', { name: 'Synthetic leads' })).toBeInTheDocument()
    expect(screen.queryByText('Avery Synthetic')).not.toBeInTheDocument()
  })
})

describe('form and dialog primitives', () => {
  it('associates labels and error messages with the control', () => {
    renderWithProviders(
      <FormField id="lead-email" label="Email" error="Enter a valid email address.">
        <Input id="lead-email" type="email" />
      </FormField>,
    )

    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address.')
  })

  it('invokes onConfirm once when a destructive dialog is confirmed', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()

    renderWithProviders(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Remove member?"
        description="They will lose access to this firm's records."
        confirmLabel="Remove"
        destructive
        onConfirm={onConfirm}
      />,
    )

    expect(await screen.findByRole('dialog')).toHaveTextContent('Remove member?')
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('does not invoke onConfirm when cancelled', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()

    renderWithProviders(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Remove member?"
        confirmLabel="Remove"
        destructive
        onConfirm={onConfirm}
      />,
    )

    await user.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(onConfirm).not.toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
