import type { ReactNode } from 'react'

import { useGetProfileQuery } from '@/api/get-profile'

interface RoleProtectedRouteProps {
  allowedRole: 'ADMIN' | 'SUPER_ADMIN_GLOBAL'
  children: ReactNode
}

export function RoleProtectedRoute({
  allowedRole,
  children,
}: RoleProtectedRouteProps) {
  const profileQuery = useGetProfileQuery()

  if (profileQuery.isLoading || profileQuery.isFetching) {
    return (
      <section className="p-8" role="status">
        Verificando acesso...
      </section>
    )
  }

  if (profileQuery.isError) {
    return (
      <section className="space-y-3 p-8" role="alert">
        <h1 className="text-xl font-semibold">Não foi possível confirmar seu perfil</h1>
        <p>Tente novamente para acessar esta página.</p>
        <button
          type="button"
          onClick={() => void profileQuery.refetch()}
          className="rounded-lg bg-[#143f32] px-4 py-2 font-medium text-white"
        >
          Tentar novamente
        </button>
      </section>
    )
  }

  if (!profileQuery.isSuccess || profileQuery.data?.role !== allowedRole) {
    return (
      <section className="space-y-2 p-8" role="alert">
        <h1 className="text-xl font-semibold">Acesso não autorizado</h1>
        <p>Seu perfil não permite acessar esta página.</p>
      </section>
    )
  }

  return <>{children}</>
}
