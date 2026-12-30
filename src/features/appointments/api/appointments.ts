import type {
  Appointment,
  AppointmentSession,
  AppointmentStatusCommand,
  CreateAppointmentInput,
  PatientOption,
  ProfessionalOption,
  ServiceOption,
  StartCurrentHourInput,
  StartCurrentHourResponse,
  UnitOption,
} from '@/@types/appointment'
import { baseApi } from '@/lib/base-api'

import { parseSessionProfile } from '@/features/session/model/session'

interface ContentResponse<T> {
  content: T[]
}

type CollectionResponse<T> = ContentResponse<T> | T[]

type AppointmentsResponse = ContentResponse<Appointment>

function contentOf<T>(value: CollectionResponse<T>) {
  return Array.isArray(value) ? value : value.content
}

export const appointmentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAppointmentSession: builder.query<AppointmentSession, void>({
      query: () => ({ url: '/auth/me' }),
      transformResponse: parseSessionProfile,
      providesTags: ['Session'],
    }),
    getPatients: builder.query<PatientOption[], void>({
      query: () => ({ url: '/patient/list' }),
      transformResponse: (response: unknown) =>
        contentOf(response as CollectionResponse<PatientOption>),
      providesTags: ['PatientCatalog'],
    }),
    getAppointmentPatients: builder.query<PatientOption[], string>({
      query: (unitId) => ({
        url: '/api/patients',
        params: { unitId },
      }),
      transformResponse: (response: unknown) =>
        contentOf(response as CollectionResponse<PatientOption>),
      providesTags: (_result, _error, unitId) => [
        { type: 'PatientCatalog', id: 'LIST' },
        { type: 'PatientCatalog', id: `UNIT-${unitId}` },
      ],
    }),
    getUnits: builder.query<UnitOption[], string | void>({
      query: () => ({ url: '/api/units' }),
      transformResponse: (response: unknown) =>
        contentOf(response as CollectionResponse<UnitOption>),
      providesTags: ['UnitCatalog'],
    }),
    getServices: builder.query<ServiceOption[], void>({
      query: () => ({ url: '/api/services' }),
      transformResponse: (response: unknown) =>
        contentOf(response as CollectionResponse<ServiceOption>),
      providesTags: ['ServiceCatalog'],
    }),
    getProfessionals: builder.query<ProfessionalOption[], string>({
      query: (serviceId) => ({
        url: '/api/professionals',
        params: { serviceId },
      }),
      transformResponse: (response: unknown) =>
        contentOf(response as CollectionResponse<ProfessionalOption>),
      providesTags: ['ProfessionalCatalog'],
    }),
    createAppointment: builder.mutation<Appointment, CreateAppointmentInput>({
      query: (data) => ({
        url: '/api/appointments',
        method: 'POST',
        data,
      }),
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
    }),
    updateAppointmentStatus: builder.mutation<
      Appointment,
      { id: string; status: AppointmentStatusCommand }
    >({
      query: ({ id, status }) => ({
        url: `/api/appointments/${id}/status`,
        method: 'PATCH',
        data: { status },
      }),
      invalidatesTags: [
        { type: 'Appointment', id: 'LIST' },
        'PackageContract',
      ],
    }),
    startCurrentHour: builder.mutation<
      StartCurrentHourResponse,
      StartCurrentHourInput
    >({
      query: (data) => ({
        url: '/api/appointments/start-current-hour',
        method: 'POST',
        data,
      }),
      invalidatesTags: [
        { type: 'Appointment', id: 'LIST' },
        'PackageContract',
      ],
    }),
    getAppointments: builder.query<
      Appointment[],
      { unitId: string; from: string; to: string }
    >({
      query: (params) => ({ url: '/api/appointments', params }),
      transformResponse: (response: unknown) =>
        (response as AppointmentsResponse).content,
      providesTags: [{ type: 'Appointment', id: 'LIST' }],
    }),
  }),
})

export const {
  useCreateAppointmentMutation,
  useUpdateAppointmentStatusMutation,
  useStartCurrentHourMutation,
  useGetAppointmentPatientsQuery,
  useGetAppointmentSessionQuery,
  useGetAppointmentsQuery,
  useGetPatientsQuery,
  useGetProfessionalsQuery,
  useGetServicesQuery,
  useGetUnitsQuery,
} = appointmentsApi
