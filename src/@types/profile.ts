export interface GetProfileResponse {
  id: string
  login: string
  role: 'ADMIN' | 'BASIC' | 'SUPER_ADMIN_GLOBAL' | string
  clinic?: {
    id: string
    code: number
    name: string
    createdAt: string
  }
  username: string
  tenantId?: string | null
  activeUnitId?: string | null
  clinicName?: string
  unitName?: string
  activeUnitName?: string
}
