import type { PatientTableProps } from '@/@types/patient'
import {
  ConfigurableDataTable,
  type DataTableColumn,
  type DataTablePagination,
} from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { PatientStatusBadge } from './patients-status-badge'

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function unitsLabel(
  unitIds: string[],
  unitNames: ReadonlyMap<string, string>,
) {
  const names = unitIds
    .map((unitId) => unitNames.get(unitId))
    .filter((name): name is string => Boolean(name))

  return names.length ? names.join(', ') : '—'
}

interface PatientTablePropsWithPagination extends PatientTableProps {
  pagination?: DataTablePagination
}

export function PatientTable({
  patients,
  unitNames,
  selectedId = null,
  isLoading = false,
  isFetching = false,
  statusUpdating = false,
  canManage = false,
  pagination,
  onSelect,
  onEdit,
  onToggleStatus,
}: PatientTablePropsWithPagination) {
  const columns: DataTableColumn<PatientTableProps['patients'][number]>[] = [
    {
      id: 'name',
      label: 'Nome',
      className: 'min-w-[230px]',
      render: (patient) => (
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-900"
          >
            {initials(patient.name)}
          </span>
          <span className="font-semibold">{patient.name}</span>
        </div>
      ),
    },
    {
      id: 'unit',
      label: 'Unidade',
      className: 'min-w-[190px]',
      render: (patient) => unitsLabel(patient.unitIds, unitNames),
    },
    {
      id: 'status',
      label: 'Situação',
      className: 'min-w-[160px]',
      render: (patient) => <PatientStatusBadge status={patient.status} />,
    },
    {
      id: 'actions',
      label: 'Ações',
      className: 'min-w-[230px]',
      render: (patient) => (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={`Detalhes de ${patient.name}`}
            onClick={(event) => {
              event.stopPropagation()
              onSelect(patient, event.currentTarget)
            }}
          >
            Detalhes
          </Button>
          {canManage ? (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={`Editar ${patient.name}`}
                onClick={(event) => {
                  event.stopPropagation()
                  onEdit(patient, event.currentTarget)
                }}
              >
                Editar
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={statusUpdating}
                aria-label={`${patient.status === 'ATIVO' ? 'Inativar' : 'Ativar'} ${patient.name}`}
                onClick={(event) => {
                  event.stopPropagation()
                  onToggleStatus(patient)
                }}
              >
                {patient.status === 'ATIVO' ? 'Inativar' : 'Ativar'}
              </Button>
            </>
          ) : null}
        </div>
      ),
    },
  ]

  return (
    <ConfigurableDataTable
      ariaLabel="Lista de pacientes"
      rows={patients}
      columns={columns}
      rowKey={(patient) => patient.id}
      selectedId={selectedId}
      isLoading={isLoading}
      isFetching={isFetching}
      updatingMessage="Atualizando lista de pacientes..."
      emptyTitle="Nenhum paciente encontrado"
      emptyDescription="Ajuste os filtros ou cadastre um novo paciente."
      getRowLabel={(patient) => patient.name}
      rowClassName="odd:bg-white even:bg-emerald-50/40 focus-visible:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 data-[state=selected]:bg-emerald-100"
      onRowSelect={onSelect}
      pagination={pagination}
    />
  )
}
