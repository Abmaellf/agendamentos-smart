export interface ServiceOffering {
  id: string
  name: string
  durationMinutes: number
  price: string
  capacity: number
  tenantId?: string
}

export interface ServiceOfferingInput {
  name: string
  durationMinutes: number
  price: string
  capacity: number
}

export interface ServiceOfferingFilters {
  name?: string
  durationMinutes?: number
  capacity?: number
}

export interface ServiceOfferingListQuery extends ServiceOfferingFilters {
  page: number
  size: number
}

export interface ServiceOfferingPage {
  content: ServiceOffering[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}
