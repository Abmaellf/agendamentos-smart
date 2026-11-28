import type { KeyboardEvent, ReactNode } from 'react'

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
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

export interface DataTableColumn<Row> {
  id: string
  label: string
  className?: string
  headerClassName?: string
  render: (row: Row) => ReactNode
}

export interface DataTablePagination {
  page: number
  totalPages: number
  totalElements: number
  last: boolean
  entityLabel: string
  disabled?: boolean
  onPageChange: (page: number) => void
}

export interface ConfigurableDataTableProps<Row> {
  rows: Row[]
  columns: DataTableColumn<Row>[]
  rowKey: (row: Row) => string
  ariaLabel: string
  emptyTitle: string
  emptyDescription?: string
  selectedId?: string | null
  isLoading?: boolean
  isFetching?: boolean
  loadingRowCount?: number
  updatingMessage?: string
  className?: string
  rowClassName?: string
  onRowSelect?: (row: Row, trigger?: HTMLElement) => void
  getRowLabel?: (row: Row) => string
  pagination?: DataTablePagination
}

function LoadingRows({ columnCount, rowCount }: { columnCount: number; rowCount: number }) {
  return Array.from({ length: rowCount }, (_, index) => (
    <TableRow key={index} aria-hidden="true">
      <TableCell colSpan={columnCount} className="p-3">
        <Skeleton className="h-9 w-full" />
      </TableCell>
    </TableRow>
  ))
}

function DataTablePaginationBar({ pagination }: { pagination: DataTablePagination }) {
  const normalizedTotalPages = Math.max(pagination.totalPages, 1)
  const isFirst = pagination.page <= 0
  const isLast =
    pagination.last || pagination.page >= normalizedTotalPages - 1
  const pageLabel = Math.min(pagination.page + 1, normalizedTotalPages)

  return (
    <div className="flex flex-col gap-4 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-muted-foreground text-sm">
        Total de {pagination.totalElements} {pagination.entityLabel}
      </span>
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium">
          Página {pageLabel} de {normalizedTotalPages}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Primeira página"
            disabled={pagination.disabled || isFirst}
            onClick={() => pagination.onPageChange(0)}
          >
            <ChevronsLeft aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Página anterior"
            disabled={pagination.disabled || isFirst}
            onClick={() => pagination.onPageChange(Math.max(pagination.page - 1, 0))}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Próxima página"
            disabled={pagination.disabled || isLast}
            onClick={() =>
              pagination.onPageChange(
                Math.min(pagination.page + 1, normalizedTotalPages - 1),
              )
            }
          >
            <ChevronRight aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Última página"
            disabled={pagination.disabled || isLast}
            onClick={() =>
              pagination.onPageChange(Math.max(normalizedTotalPages - 1, 0))
            }
          >
            <ChevronsRight aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function ConfigurableDataTable<Row>({
  rows,
  columns,
  rowKey,
  ariaLabel,
  emptyTitle,
  emptyDescription,
  selectedId = null,
  isLoading = false,
  isFetching = false,
  loadingRowCount = 5,
  updatingMessage = 'Atualizando lista...',
  className,
  rowClassName,
  onRowSelect,
  getRowLabel,
  pagination,
}: ConfigurableDataTableProps<Row>) {
  function handleRowKeyDown(
    event: KeyboardEvent<HTMLTableRowElement>,
    row: Row,
  ) {
    if (!onRowSelect || event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onRowSelect(row, event.currentTarget)
    }
  }

  return (
    <section
      aria-label={ariaLabel}
      className={cn(
        'overflow-hidden rounded-xl border bg-white shadow-sm',
        className,
      )}
    >
      <div className="relative overflow-x-auto" aria-busy={isFetching}>
        <Table>
          <TableHeader className="bg-emerald-700 text-white">
            <TableRow className="hover:bg-emerald-700">
              {columns.map((column) => (
                <TableHead
                  key={column.id}
                  className={cn('text-white', column.headerClassName)}
                >
                  {column.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <LoadingRows
                columnCount={columns.length}
                rowCount={loadingRowCount}
              />
            ) : null}

            {!isLoading && rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-40 text-center">
                  <p className="font-semibold">{emptyTitle}</p>
                  {emptyDescription ? (
                    <p className="text-muted-foreground text-sm">
                      {emptyDescription}
                    </p>
                  ) : null}
                </TableCell>
              </TableRow>
            ) : null}

            {!isLoading
              ? rows.map((row) => {
                  const id = rowKey(row)
                  const selected = selectedId === id

                  return (
                    <TableRow
                      key={id}
                      tabIndex={onRowSelect ? 0 : undefined}
                      aria-selected={onRowSelect ? selected : undefined}
                      aria-label={getRowLabel?.(row)}
                      data-state={selected ? 'selected' : undefined}
                      className={cn(
                        onRowSelect ? 'cursor-pointer' : undefined,
                        rowClassName,
                      )}
                      onClick={
                        onRowSelect
                          ? () => onRowSelect(row)
                          : undefined
                      }
                      onKeyDown={(event) => handleRowKeyDown(event, row)}
                    >
                      {columns.map((column) => (
                        <TableCell key={column.id} className={column.className}>
                          {column.render(row)}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })
              : null}
          </TableBody>
        </Table>
        {isFetching && !isLoading ? (
          <p className="sr-only" role="status" aria-live="polite">
            {updatingMessage}
          </p>
        ) : null}
      </div>
      {pagination ? <DataTablePaginationBar pagination={pagination} /> : null}
    </section>
  )
}
