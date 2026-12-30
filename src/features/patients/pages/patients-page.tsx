import { AlertCircle, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'

import type { PatientFilters, PatientListItem, UpdatePatientInput } from '@/@types/patient'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  useGetAppointmentSessionQuery,
  useGetUnitsQuery,
} from '@/features/appointments/api/appointments'
import { PageContainer, PageHeader } from '@/components/page-shell'

import {
  useGetPatientPageQuery,
  useGetPatientQuery,
  useUpdatePatientMutation,
  useUpdatePatientStatusMutation,
} from '../api/patients'
import { PatientDetailModal } from '../components/patient-detail-modal'
import { PatientEditModal } from '../components/edit-patient-modal'
import {
  useGetPackageContractDetailQuery,
  useGetPatientPackageContractsQuery,
  type PackageContractSummary,
} from '../api/package-contracts'
import { PatientPackageHistory } from '../components/patient-package-history'
import { PackageContractAppointmentsModal } from '../components/package-contract-appointments-modal'
import { PatientFormModal } from '../components/patient-form-modal'
import { PatientTableFilter } from '../components/patient-table-filter'
import { PatientTable } from '../components/patient-table'
import { patientErrorMessage } from '../model/patient-errors'

const PAGE_SIZE = 5
const CONTRACT_PAGE_SIZE = 5
const emptyFilters: PatientFilters = { name: '' }

export function Patient() {
  const [pageIndex, setPageIndex] = useState(0)
  const [filters, setFilters] = useState<PatientFilters>(emptyFilters)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [contractPage, setContractPage] = useState(0)
  const [activeContract, setActiveContract] =
    useState<PackageContractSummary | null>(null)
  const detailReturnFocus = useRef<HTMLElement | null>(null)
  const editReturnFocus = useRef<HTMLElement | null>(null)
  const contractReturnFocus = useRef<HTMLElement | null>(null)

  const sessionQuery = useGetAppointmentSessionQuery()
  const unitsQuery = useGetUnitsQuery()
  const patientsQuery = useGetPatientPageQuery({
    page: pageIndex,
    size: PAGE_SIZE,
    name: filters.name || undefined,
    unitId: filters.unitId,
    status: filters.status,
  })
  const detailQuery = useGetPatientQuery(selectedId ?? '', {
    skip: !selectedId,
  })
  const historyPatientId = editingId ?? selectedId
  const contractsQuery = useGetPatientPackageContractsQuery(
    {
      patientId: historyPatientId ?? '',
      page: contractPage,
      size: CONTRACT_PAGE_SIZE,
    },
    { skip: !historyPatientId || (!detailOpen && !editOpen) },
  )
  const contractDetailQuery = useGetPackageContractDetailQuery(
    activeContract?.id ?? '',
    { skip: !activeContract, refetchOnMountOrArgChange: true },
  )
  const [updatePatient, updatePatientState] = useUpdatePatientMutation()
  const [updatePatientStatus, updatePatientStatusState] =
    useUpdatePatientStatusMutation()

  const units = unitsQuery.data ?? []
  const isAdmin = sessionQuery.data?.user.role === 'ADMIN'
  const filterUnits = useMemo(
    () =>
      isAdmin
        ? units
        : sessionQuery.data?.activeUnitId
          ? units.filter((unit) => unit.id === sessionQuery.data?.activeUnitId)
          : [],
    [isAdmin, sessionQuery.data?.activeUnitId, units],
  )
  const unitNames = useMemo(
    () => new Map(units.map((unit) => [unit.id, unit.name])),
    [units],
  )

  const response = patientsQuery.data
  const patients = response?.content ?? []
  const selectedListItem =
    patients.find((patient) => patient.id === selectedId) ?? null
  const selectedPatient = selectedId
    ? detailQuery.currentData ?? selectedListItem
    : null
  const editingPatient = editingId
    ? detailQuery.currentData ?? patients.find((patient) => patient.id === editingId) ?? null
    : null

  const history = historyPatientId ? (
    <PatientPackageHistory
      data={contractsQuery.currentData}
      isLoading={contractsQuery.isLoading}
      isFetching={contractsQuery.isFetching}
      isError={contractsQuery.isError}
      onRetry={() => void contractsQuery.refetch()}
      onPageChange={(page) => setContractPage(page)}
      onOpenContract={(contract, trigger) => {
        contractReturnFocus.current = trigger
        setActiveContract(contract)
      }}
    />
  ) : null

  useEffect(() => {
    if (selectedId && !patients.some((patient) => patient.id === selectedId)) {
      setSelectedId(null)
      setDetailOpen(false)
    }
  }, [patients, selectedId])

  function applyFilters(nextFilters: PatientFilters) {
    setFilters(nextFilters)
    setPageIndex(0)
    setSelectedId(null)
    setDetailOpen(false)
  }

  function clearFilters() {
    setFilters(emptyFilters)
    setPageIndex(0)
    setSelectedId(null)
    setDetailOpen(false)
  }

  function selectPatient(patient: PatientListItem, trigger?: HTMLElement) {
    if (selectedId !== patient.id) {
      setContractPage(0)
      setActiveContract(null)
    }
    setSelectedId(patient.id)
    detailReturnFocus.current =
      trigger ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null)
    setDetailOpen(true)
  }

  function openEditModal(patient: PatientListItem, trigger?: HTMLElement) {
    if (selectedId !== patient.id) {
      setContractPage(0)
      setActiveContract(null)
    }
    editReturnFocus.current =
      trigger ??
      detailReturnFocus.current ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null)
    setSelectedId(patient.id)
    setDetailOpen(false)
    setEditingId(patient.id)
    setEditOpen(true)
  }

  function handleDetailOpenChange(open: boolean) {
    if (!open && activeContract) return
    setDetailOpen(open)

    if (!open) {
      requestAnimationFrame(() => detailReturnFocus.current?.focus())
    }
  }

  function handleEditOpenChange(open: boolean) {
    if (!open && activeContract) return
    setEditOpen(open)

    if (!open) {
      setEditingId(null)
      requestAnimationFrame(() => editReturnFocus.current?.focus())
    }
  }

  function handleContractOpenChange(open: boolean) {
    if (!open) {
      setActiveContract(null)
      requestAnimationFrame(() => {
        if (contractReturnFocus.current?.isConnected) {
          contractReturnFocus.current.focus()
        }
      })
    }
  }

  async function submitEdit(data: UpdatePatientInput) {
    if (!editingId) return

    try {
      await updatePatient({ id: editingId, data }).unwrap()
      toast.success('Paciente atualizado com sucesso.')
      handleEditOpenChange(false)
    } catch (error) {
      toast.error(patientErrorMessage(error, 'update'))
    }
  }

  async function toggleStatus(patient: PatientListItem) {
    try {
      const active = patient.status !== 'ATIVO'
      await updatePatientStatus({ id: patient.id, active }).unwrap()
      toast.success(active ? 'Paciente ativado.' : 'Paciente inativado.')
    } catch (error) {
      toast.error(patientErrorMessage(error, 'status'))
    }
  }

  return (
    <PageContainer contentClassName="max-w-[2048px]">
      <PageHeader
        title="Pacientes"
        description="Gerencie o cadastro, as unidades e a situação dos seus pacientes."
        icon={<UsersRound className="size-7" aria-hidden="true" />}
        actions={<div className="flex items-center gap-2"><Button asChild variant="outline"><Link to="/imports/patients">Importar CSV</Link></Button><PatientFormModal /></div>}
      />

      <PatientTableFilter
        value={filters}
        units={filterUnits}
        unitsLoading={unitsQuery.isLoading}
        disabled={patientsQuery.isFetching}
        onApply={applyFilters}
        onClear={clearFilters}
      />

      {unitsQuery.isError ? (
        <p className="text-sm text-amber-800" role="status">
          O catálogo de unidades não pôde ser carregado; os nomes das unidades
          podem ficar indisponíveis.
        </p>
      ) : null}

      {patientsQuery.isError ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Falha ao carregar pacientes</AlertTitle>
          <AlertDescription>
            <p>{patientErrorMessage(patientsQuery.error, 'list')}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => patientsQuery.refetch()}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <PatientTable
        patients={patientsQuery.isError ? [] : patients}
        unitNames={unitNames}
        selectedId={selectedId}
        isLoading={patientsQuery.isLoading}
        isFetching={patientsQuery.isFetching}
        statusUpdating={updatePatientStatusState.isLoading}
        canManage={isAdmin}
        onSelect={selectPatient}
        onEdit={openEditModal}
        onToggleStatus={(patient) => void toggleStatus(patient)}
        pagination={{
          page: response?.page ?? pageIndex,
          totalPages: response?.totalPages ?? 0,
          totalElements: response?.totalElements ?? 0,
          last: response?.last ?? true,
          disabled: patientsQuery.isFetching,
          entityLabel: 'paciente(s)',
          onPageChange: (nextPage) => setPageIndex(Math.max(nextPage, 0)),
        }}
      />

      <PatientDetailModal
        open={detailOpen}
        patient={selectedPatient}
        unitNames={unitNames}
        isLoading={detailQuery.isLoading}
        isError={detailQuery.isError}
        statusUpdating={updatePatientStatusState.isLoading}
        canManage={isAdmin}
        history={history}
        onOpenChange={handleDetailOpenChange}
        onEdit={openEditModal}
        onToggleStatus={(patient) => void toggleStatus(patient)}
      />

      <PatientEditModal
        open={editOpen}
        patient={editingPatient}
        units={units}
        isLoading={Boolean(editingId && detailQuery.isLoading)}
        isSaving={updatePatientState.isLoading}
        history={history}
        onOpenChange={handleEditOpenChange}
        onSubmit={(data) => void submitEdit(data)}
      />

      <PackageContractAppointmentsModal
        open={Boolean(activeContract)}
        contract={activeContract}
        data={contractDetailQuery.currentData}
        isFetching={contractDetailQuery.isFetching}
        isError={contractDetailQuery.isError}
        onRetry={() => void contractDetailQuery.refetch()}
        onOpenChange={handleContractOpenChange}
      />

      {patientsQuery.isFetching && !patientsQuery.isLoading ? (
        <p className="sr-only" role="status" aria-live="polite">
          Atualizando lista de pacientes...
        </p>
      ) : null}
    </PageContainer>
  )
}
