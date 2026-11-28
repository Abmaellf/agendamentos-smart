import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ConfigurableDataTable } from '@/components/data-table'
import { renderWithProviders } from '@/test/render'

interface Row {
  id: string
  name: string
}

const rows: Row[] = [
  { id: 'row-1', name: 'Primeiro registro' },
  { id: 'row-2', name: 'Segundo registro' },
]

const columns = [
  {
    id: 'name',
    label: 'Nome',
    render: (row: Row) => row.name,
  },
  {
    id: 'actions',
    label: 'Ações',
    render: () => 'Detalhes',
  },
]

describe('ConfigurableDataTable', () => {
  it('renderiza colunas configuradas, seleção por teclado e paginação', async () => {
    const user = userEvent.setup()
    const onRowSelect = vi.fn()
    const onPageChange = vi.fn()

    renderWithProviders(
      <ConfigurableDataTable
        ariaLabel="Lista de registros"
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        selectedId="row-1"
        onRowSelect={onRowSelect}
        getRowLabel={(row) => row.name}
        emptyTitle="Nenhum registro"
        pagination={{
          page: 0,
          totalPages: 2,
          totalElements: 3,
          last: false,
          entityLabel: 'registro(s)',
          onPageChange,
        }}
      />,
    )

    expect(screen.getByRole('columnheader', { name: 'Nome' })).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'Ações' })).toBeVisible()
    expect(screen.getByText('Total de 3 registro(s)')).toBeVisible()
    expect(screen.getByRole('row', { name: 'Primeiro registro' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    const row = screen.getByRole('row', { name: 'Segundo registro' })
    row.focus()
    await user.keyboard('{Enter}')
    expect(onRowSelect).toHaveBeenCalledWith(rows[1], row)

    await user.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it('diferencia carregamento, atualização e vazio', () => {
    const { rerender } = renderWithProviders(
      <ConfigurableDataTable
        ariaLabel="Lista vazia"
        rows={[]}
        columns={columns}
        rowKey={(row) => row.id}
        emptyTitle="Nenhum registro encontrado"
        emptyDescription="Cadastre um registro para começar."
        isLoading
        isFetching
      />,
    )

    expect(screen.getByRole('region', { name: 'Lista vazia' })).toHaveAttribute(
      'aria-label',
      'Lista vazia',
    )
    expect(screen.queryByText('Nenhum registro encontrado')).not.toBeInTheDocument()

    rerender(
      <ConfigurableDataTable
        ariaLabel="Lista vazia"
        rows={[]}
        columns={columns}
        rowKey={(row) => row.id}
        emptyTitle="Nenhum registro encontrado"
        emptyDescription="Cadastre um registro para começar."
      />,
    )

    expect(screen.getByText('Nenhum registro encontrado')).toBeVisible()
    expect(screen.getByText('Cadastre um registro para começar.')).toBeVisible()
  })
})
