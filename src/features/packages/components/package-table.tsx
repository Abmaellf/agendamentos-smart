import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ConfigurableDataTable,
  type DataTableColumn,
  type DataTablePagination,
} from '@/components/data-table'

import type { ServicePackage } from '../api/packages'
import { packageDisplayDescription } from '../model/package-description'

interface PackageTableProps {
  items: ServicePackage[]
  selectedId: string | null
  isLoading?: boolean
  isFetching?: boolean
  statusUpdating?: boolean
  pagination?: DataTablePagination
  onSelect: (item: ServicePackage, trigger?: HTMLElement) => void
  onEdit: (item: ServicePackage, trigger: HTMLElement) => void
  onToggleStatus: (item: ServicePackage) => void
}

export function PackageTable({
  items,
  selectedId,
  isLoading = false,
  isFetching = false,
  statusUpdating = false,
  pagination,
  onSelect,
  onEdit,
  onToggleStatus,
}: PackageTableProps) {
  const columns: DataTableColumn<ServicePackage>[] = [
    {
      id: 'description',
      label: 'Descrição',
      className: 'font-medium',
      headerClassName: 'min-w-[220px]',
      render: (item) => <span className="break-words">{packageDisplayDescription(item)}</span>,
    },
    {
      id: 'service',
      label: 'Serviço',
      headerClassName: 'min-w-[170px]',
      render: (item) => item.serviceName,
    },
    {
      id: 'unit',
      label: 'Unidade',
      headerClassName: 'min-w-[150px]',
      render: (item) => item.unitName,
    },
    {
      id: 'sessions',
      label: 'Sessões',
      render: (item) => item.totalSessions,
    },
    {
      id: 'frequency',
      label: 'Frequência',
      render: (item) => `${item.weeklyFrequency} por semana`,
    },
    {
      id: 'value',
      label: 'Valor',
      render: (item) => `R$ ${item.totalPrice}`,
    },
    {
      id: 'status',
      label: 'Situação',
      render: (item) => (
        <Badge variant={item.active ? 'default' : 'outline'}>
          {item.active ? 'Ativo' : 'Inativo'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      label: 'Ações',
      headerClassName: 'min-w-[190px]',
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
            disabled={statusUpdating}
            onClick={(event) => {
              event.stopPropagation()
              onToggleStatus(item)
            }}
          >
            {item.active ? 'Desativar' : 'Ativar'}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <ConfigurableDataTable
      ariaLabel="Lista de pacotes"
      rows={items}
      columns={columns}
      rowKey={(item) => item.id}
      selectedId={selectedId}
      isLoading={isLoading}
      isFetching={isFetching}
      updatingMessage="Atualizando lista de pacotes..."
      emptyTitle="Nenhum pacote encontrado"
      emptyDescription="Ajuste os filtros ou cadastre um novo pacote."
      getRowLabel={(item) => packageDisplayDescription(item)}
      onRowSelect={onSelect}
      pagination={pagination}
    />
  )
}
