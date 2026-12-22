import type { ReactNode } from 'react'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export interface DataTableColumn<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  /** Accessible caption describing the table contents. */
  caption: string
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  emptyState?: ReactNode
  className?: string
}

/**
 * Bounded tabular layout with explicit loading, error, and empty states.
 * Pagination controls are rendered by the caller beneath the table; data fetching
 * stays in feature hooks so this stays presentational.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  loading = false,
  error = null,
  onRetry,
  emptyState,
  className,
}: DataTableProps<T>) {
  if (error) {
    return <ErrorState description={error} onRetry={onRetry} />
  }

  if (!loading && rows.length === 0) {
    return (
      <>
        {emptyState ?? (
          <EmptyState
            title="Nothing here yet"
            description="Records will appear here once they are created."
          />
        )}
      </>
    )
  }

  return (
    <div className={cn('overflow-hidden rounded-lg border', className)}>
      <Table>
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.key} className={column.className}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading
            ? Array.from({ length: 3 }, (_, rowIndex) => (
                <TableRow key={`skeleton-${rowIndex}`}>
                  {columns.map((column) => (
                    <TableCell key={column.key}>
                      <Skeleton className="h-4 w-full max-w-40" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : rows.map((row) => (
                <TableRow key={getRowKey(row)}>
                  {columns.map((column) => (
                    <TableCell key={column.key} className={column.className}>
                      {column.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  )
}
