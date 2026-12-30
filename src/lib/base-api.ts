import { createApi } from '@reduxjs/toolkit/query/react'

import { axiosBaseQuery } from './axios-base-query'

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery,
  tagTypes: [
    'Appointment',
    'Session',
    'Profile',
    'PatientCatalog',
    'PackageContract',
    'UnitCatalog',
    'ServiceCatalog',
    'ProfessionalCatalog',
    'ServiceOffering',
    'ServicePackage',
    'UserAccount',
    'PlatformClinic',
  ],
  endpoints: () => ({}),
})
