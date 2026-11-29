import type {
  ServiceOffering,
  ServiceOfferingInput,
  ServiceOfferingListQuery,
  ServiceOfferingPage,
} from '@/@types/service'
import { baseApi } from '@/lib/base-api'

interface PageFallback {
  page: number
  size: number
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function numberOr(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function normalizeServiceOfferingPage(
  value: unknown,
  fallback: PageFallback = { page: 0, size: 10 },
): ServiceOfferingPage {
  const record = asRecord(value)
  const content = Array.isArray(value)
    ? (value as ServiceOffering[])
    : Array.isArray(record?.content)
      ? (record.content as ServiceOffering[])
      : []
  const hasPaginationMetadata =
    record &&
    typeof record.page === 'number' &&
    typeof record.size === 'number' &&
    typeof record.totalElements === 'number' &&
    typeof record.totalPages === 'number' &&
    typeof record.last === 'boolean'

  if (hasPaginationMetadata) {
    return {
      content,
      page: numberOr(record.page, fallback.page),
      size: numberOr(record.size, fallback.size),
      totalElements: numberOr(record.totalElements, content.length),
      totalPages: numberOr(record.totalPages, content.length ? 1 : 0),
      last: Boolean(record.last),
    }
  }

  return {
    content,
    page: 0,
    size: fallback.size,
    totalElements: content.length,
    totalPages: content.length ? 1 : 0,
    last: true,
  }
}

export const serviceOfferingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getServiceOfferings: builder.query<
      ServiceOfferingPage,
      ServiceOfferingListQuery | void
    >({
      query: (params) => {
        const query = params ?? { page: 0, size: 10 }
        const { page, size, name, durationMinutes, capacity } = query

        return {
          url: '/api/service-offerings',
          params: {
            page,
            size,
            ...(name ? { name } : {}),
            ...(durationMinutes === undefined ? {} : { durationMinutes }),
            ...(capacity === undefined ? {} : { capacity }),
          },
        }
      },
      transformResponse: (value, _meta, arg) =>
        normalizeServiceOfferingPage(value, {
          page: arg?.page ?? 0,
          size: arg?.size ?? 10,
        }),
      providesTags: (result) => [
        { type: 'ServiceOffering', id: 'LIST' },
        ...(result?.content.map((item) => ({
          type: 'ServiceOffering' as const,
          id: item.id,
        })) ?? []),
      ],
    }),
    getServiceOffering: builder.query<ServiceOffering, string>({
      query: (id) => ({ url: `/api/service-offerings/${id}` }),
      providesTags: (_result, _error, id) => [
        { type: 'ServiceOffering', id },
      ],
    }),
    createServiceOffering: builder.mutation<
      ServiceOffering,
      ServiceOfferingInput
    >({
      query: (data) => ({
        url: '/api/service-offerings',
        method: 'POST',
        data,
      }),
      invalidatesTags: ['ServiceOffering', 'ServiceCatalog'],
    }),
    updateServiceOffering: builder.mutation<
      ServiceOffering,
      { id: string; data: ServiceOfferingInput }
    >({
      query: ({ id, data }) => ({
        url: `/api/service-offerings/${id}`,
        method: 'PATCH',
        data,
      }),
      invalidatesTags: ['ServiceOffering', 'ServiceCatalog'],
    }),
    deleteServiceOffering: builder.mutation<void, string>({
      query: (id) => ({
        url: `/api/service-offerings/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ServiceOffering', 'ServiceCatalog'],
    }),
  }),
})

export const {
  useGetServiceOfferingsQuery,
  useGetServiceOfferingQuery,
  useCreateServiceOfferingMutation,
  useUpdateServiceOfferingMutation,
  useDeleteServiceOfferingMutation,
} = serviceOfferingsApi
