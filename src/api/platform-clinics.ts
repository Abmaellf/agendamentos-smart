import { baseApi } from '@/lib/base-api'

export interface PlatformClinic {
  id: string
  name: string
  activeCount: number
  maxActiveUsers: number
}

export interface UpdatePlatformClinicSettingsInput {
  clinicId: string
  maxActiveUsers: number
}

export const platformClinicsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPlatformClinics: builder.query<PlatformClinic[], { search?: string } | void>({
      query: (params) => ({ url: '/api/platform/clinics', params }),
      providesTags: ['PlatformClinic'],
    }),
    updatePlatformClinicSettings: builder.mutation<PlatformClinic, UpdatePlatformClinicSettingsInput>({
      query: ({ clinicId, maxActiveUsers }) => ({
        url: `/api/platform/clinics/${clinicId}/settings`,
        method: 'PATCH',
        data: { maxActiveUsers },
      }),
      invalidatesTags: ['PlatformClinic'],
    }),
  }),
})

export const { useGetPlatformClinicsQuery, useUpdatePlatformClinicSettingsMutation } = platformClinicsApi
