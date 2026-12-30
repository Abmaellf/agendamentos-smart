import type { AppointmentStatus } from '@/@types/appointment'
import { baseApi } from '@/lib/base-api'

export interface PackageContractSummary {
  id: string
  patientId: string
  packageId: string
  createdAt: string
  description: string | null
  serviceId: string
  unitId: string
  unitName: string
  totalSessions: number
  totalPrice: string
}

export interface PackageContractPage {
  content: PackageContractSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export interface PackageContractSession {
  id: string
  sequence: number
  date: string
  time: string
  status: AppointmentStatus
}

export interface PackageContractDetail {
  contract: PackageContractSummary
  appointments: PackageContractSession[]
}

export interface PatientPackageContractsQuery {
  patientId: string
  page: number
  size: number
}

export const packageContractsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPatientPackageContracts: builder.query<
      PackageContractPage,
      PatientPackageContractsQuery
    >({
      query: (params) => ({ url: '/api/package-contracts', params }),
      providesTags: (_result, _error, { patientId }) => [
        { type: 'PackageContract', id: `PATIENT-${patientId}` },
      ],
    }),
    getPackageContractDetail: builder.query<PackageContractDetail, string>({
      query: (id) => ({ url: `/api/package-contracts/${id}` }),
      providesTags: (_result, _error, id) => [
        { type: 'PackageContract', id },
      ],
    }),
  }),
})

export const {
  useGetPatientPackageContractsQuery,
  useGetPackageContractDetailQuery,
} = packageContractsApi
