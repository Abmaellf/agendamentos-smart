import { baseApi } from '@/lib/base-api'

export interface UserAccount {
  id: string
  login: string
  role: 'USER'
  unitId: string
  unitName: string
  active: boolean
}

export interface UserListResponse {
  users: UserAccount[]
  activeCount: number
  maxActiveUsers: number
}

export interface CreateUserInput {
  login: string
  password: string
  unitId: string
}

export interface UpdateUserInput {
  login: string
  unitId: string
  password?: string
}

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<UserListResponse, void>({
      query: () => ({ url: '/api/users' }),
      providesTags: [{ type: 'UserAccount', id: 'LIST' }],
    }),
    createUser: builder.mutation<UserAccount, CreateUserInput>({
      query: (data) => ({ url: '/api/users', method: 'POST', data }),
      invalidatesTags: [{ type: 'UserAccount', id: 'LIST' }],
    }),
    updateUser: builder.mutation<
      UserAccount,
      { id: string; data: UpdateUserInput }
    >({
      query: ({ id, data }) => ({
        url: `/api/users/${id}`,
        method: 'PATCH',
        data,
      }),
      invalidatesTags: [{ type: 'UserAccount', id: 'LIST' }],
    }),
    updateUserStatus: builder.mutation<
      UserAccount,
      { id: string; active: boolean }
    >({
      query: ({ id, active }) => ({
        url: `/api/users/${id}/status`,
        method: 'PATCH',
        data: { active },
      }),
      invalidatesTags: [{ type: 'UserAccount', id: 'LIST' }],
    }),
  }),
})

export const {
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useUpdateUserStatusMutation,
} = usersApi
