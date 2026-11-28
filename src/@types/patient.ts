export type PatientStatus = 'ATIVO' | 'INATIVO'

export interface PatientPrincipalService {
  id: string
  name: string
}

export interface PatientListItem {
  id: string
  code: number
  name: string
  clinicId: string
  unitIds: string[]
  createdAt: string
  status?: PatientStatus | null
  principalService?: PatientPrincipalService | null
}

export interface PatientListResponse {
  content: PatientListItem[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export interface PatientListQuery {
  page: number
  size: number
  name?: string
  unitId?: string
  status?: PatientStatus
}

export interface PatientFilters {
  name: string
  unitId?: string
  status?: PatientStatus
}

export interface PatientUnitOption {
  id: string
  name: string
}

export interface CreatePatientInput {
  name: string
  unitIds: string[]
}

export interface UpdatePatientInput {
  name: string
  unitIds: string[]
}

export interface CreatePatientFormValues {
  name: string
  unitIds: string[]
}

export interface PatientTableFilterProps {
  value: PatientFilters
  units: PatientUnitOption[]
  unitsLoading: boolean
  disabled?: boolean
  onApply: (filters: PatientFilters) => void
  onClear: () => void
}

export interface PatientTableRowsProps {
  patient: PatientListItem
  selected?: boolean
  onSelect: (patient: PatientListItem, trigger?: HTMLElement) => void
}

export interface PatientTableProps {
  patients: PatientListItem[]
  unitNames: ReadonlyMap<string, string>
  selectedId?: string | null
  isLoading?: boolean
  isFetching?: boolean
  statusUpdating?: boolean
  canManage?: boolean
  onEdit: (patient: PatientListItem, trigger: HTMLElement) => void
  onToggleStatus: (patient: PatientListItem) => void
  onSelect: (patient: PatientListItem, trigger?: HTMLElement) => void
}

export interface PaginationProps {
  pageIndex: number
  totalPages: number
  totalCount: number
  isLast: boolean
  onFirst: () => void
  onPrevious: () => void
  onNext: () => void
  onLast: () => void
}
