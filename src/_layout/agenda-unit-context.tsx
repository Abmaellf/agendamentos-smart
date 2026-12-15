import {
  createContext,
  useContext,
  useState,
  type PropsWithChildren,
} from 'react'

import type { AppointmentSession, UnitOption } from '@/@types/appointment'
import {
  useGetAppointmentSessionQuery,
  useGetUnitsQuery,
} from '@/features/appointments/api/appointments'

interface AgendaUnitContextValue {
  sessionQuery: {
    data?: AppointmentSession
    isLoading: boolean
    isError: boolean
    refetch: () => unknown
  }
  unitsQuery: {
    data?: UnitOption[]
    isLoading: boolean
    isError: boolean
    refetch: () => unknown
  }
  unitOptions: UnitOption[]
  selectedUnitId: string | undefined
  selectedUnitName: string | undefined
  selectUnit: (unitId: string) => void
}

const AgendaUnitContext = createContext<AgendaUnitContextValue | undefined>(
  undefined,
)

export function AgendaUnitProvider({
  enabled,
  children,
}: PropsWithChildren<{ enabled: boolean }>) {
  const sessionQuery = useGetAppointmentSessionQuery(undefined, {
    skip: !enabled,
  })
  const session = sessionQuery.data
  const sessionKey = session
    ? `${session.tenantId}:${session.user.id}:${session.user.role}`
    : undefined
  const unitsQuery = useGetUnitsQuery(sessionKey, {
    skip: !enabled || !session,
  })
  const unitOptions =
    unitsQuery.data?.filter((unit) => unit.tenantId === session?.tenantId) ?? []
  const [choice, setChoice] = useState<{
    sessionKey: string
    unitId: string
  } | null>(null)
  const requestedUnitId =
    choice && choice.sessionKey === sessionKey
      ? choice.unitId
      : session?.activeUnitId
  const selectedUnitId =
    session?.user.role === 'BASIC'
      ? session.activeUnitId
      : unitOptions.some((unit) => unit.id === requestedUnitId)
        ? requestedUnitId
        : undefined
  const selectedUnitName = unitOptions.find(
    (unit) => unit.id === selectedUnitId,
  )?.name

  function selectUnit(unitId: string) {
    if (
      session?.user.role !== 'ADMIN' ||
      !sessionKey ||
      !unitOptions.some((unit) => unit.id === unitId)
    ) {
      return
    }
    setChoice({ sessionKey, unitId })
  }

  return (
    <AgendaUnitContext.Provider
      value={{
        sessionQuery,
        unitsQuery,
        unitOptions,
        selectedUnitId,
        selectedUnitName,
        selectUnit,
      }}
    >
      {children}
    </AgendaUnitContext.Provider>
  )
}

export function useAgendaUnit() {
  const context = useContext(AgendaUnitContext)
  if (!context) {
    throw new Error('useAgendaUnit must be used inside AgendaUnitProvider')
  }
  return context
}
