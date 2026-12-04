import { baseApi } from '@/lib/base-api'
import type { SignInBody, SignInResponse } from '@/@types/auth'

export const platformSignInApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    platformSignIn: builder.mutation<SignInResponse, SignInBody>({
      query: (data) => ({ url: '/auth/platform/login', method: 'POST', data }),
    }),
  }),
})

export const { usePlatformSignInMutation } = platformSignInApi
