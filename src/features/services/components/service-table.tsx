import { Button } from '@/components/ui/button'
import {
  ConfigurableDataTable,
  type DataTableColumn,
  type DataTablePagination,
} from '@/components/data-table'
import type { ServiceOffering } from '@/@types/service'

interface ServiceTableProps {
  items: ServiceOffering[]
  selectedId: string | null
  isLoading?: boolean
  isFetching?: boolean
  actionUpdating?: boolean
  pagination?: DataTablePagination
  onSelect: (item: ServiceOffering, trigger?: HTMLElement) => void
  onEdit: (item: ServiceOffering, trigger: HTMLElement) => void
  onDelete: (item: ServiceOffering, trigger: HTMLElement) => void
}

export function ServiceTable({
  items,
  selectedId,
  isLoading = false,
  isFetching = false,
  actionUpdating = false,
  pagination,
  onSelect,
  onEdit,
  onDelete,
}: ServiceTableProps) {
  const columns: DataTableColumn<ServiceOffering>[] = [
    {
      id: 'name',
      label: 'Nome',
      className: 'font-medium',
      headerClassName: 'min-w-[220px]',
      render: (item) => item.name,
    },
    {
      id: 'duration',
      label: 'Duração',
      render: (item) => `${item.durationMinutes} min`,
    },
    {
      id: 'price',
      label: 'Preço',
      render: (item) => `R$ ${item.price}`,
    },
    {
      id: 'capacity',
      label: 'Capacidade',
      render: (item) => item.capacity,
    },
    {
      id: 'actions',
      label: 'Ações',
      headerClassName: 'min-w-[230px]',
      render: (item) => (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation()
              onSelect(item, event.currentTarget)
            }}
          >
            Detalhes
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation()
              onEdit(item, event.currentTarget)
            }}
          >
            Editar
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={actionUpdating}
            onClick={(event) => {
              event.stopPropagation()
              onDelete(item, event.currentTarget)
            }}
          >
            Excluir
          </Button>
        </div>
      ),
    },
  ]

  return (
    <ConfigurableDataTable
      ariaLabel="Lista de serviços oferecidos"
      rows={items}
      columns={columns}
      rowKey={(item) => item.id}
      selectedId={selectedId}
      isLoading={isLoading}
      isFetching={isFetching}
      updatingMessage="Atualizando lista de serviços..."
      emptyTitle="Nenhum serviço encontrado"
      emptyDescription="Ajuste os filtros ou cadastre um novo serviço."
      getRowLabel={(item) => item.name}
      onRowSelect={onSelect}
      pagination={pagination}
    />
  )
}
