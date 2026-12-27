import { addDays, format, startOfWeek } from 'date-fns'
import { ptBR } from 'date-fns/locale/pt-BR'
import {
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  List,
  LoaderCircle,
  Plus,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'

import type { AppointmentStatus } from '@/@types/appointment'
import type { Appointment } from '@/@types/appointment'
import { useAgendaUnit } from '@/_layout/agenda-unit-context'
import { useAppShellDate } from '@/_layout/app-shell-context'
import { useCompactViewport } from '@/_layout/use-compact-viewport'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  useGetAppointmentsQuery,
  useStartCurrentHourMutation,
} from '@/features/appointments/api/appointments'
import { isEmptyAppointmentHour, isFutureLocalAppointmentTime } from '@/features/appointments/model/agenda-cell'
import { PackageAppointmentDialog } from '@/features/packages/components/package-appointment-dialog'
import { cn } from '@/lib/utils'

import { AppointmentDetailsDialog } from '../components/appointment-details-dialog'
import { startCurrentHourErrorMessage } from '../model/appointment-errors'
import { getCurrentHourContext } from '../model/current-hour'

import {
  buildDailyAppointmentGrid,
  buildVisualAppointmentLayout,
  buildWeeklyAppointmentGrid,
  WEEK_GRID_END_HOUR,
  WEEK_GRID_END_MINUTES,
  WEEK_GRID_START_HOUR,
} from '../model/weekly-grid'

const feedbackPanelClassName =
  'mx-4 mt-3 mb-2 rounded-[0.35rem] border-brand/10 bg-white bg-[linear-gradient(135deg,#fff_0%,#f4faf7_100%)] px-4 py-3 text-[#4f4d4a]'

const appointmentStatusClassNames = {
  AGENDADO: 'bg-appointment-yellow text-black',
  FALTA: 'bg-appointment-red text-white',
  REAGENDADO: 'bg-appointment-yellow text-black',
  CANCELADO: 'bg-appointment-graphite text-white',
  ATENDENDO: 'bg-appointment-blue text-white',
  FINALIZADO: 'bg-appointment-green text-white',
} satisfies Record<AppointmentStatus, string>

const HOUR_HEIGHT_PX = 64
const MINUTE_HEIGHT_PX = HOUR_HEIGHT_PX / 60
const COMPACT_TIME_RULER_WIDTH_PX = 60

const appointmentStatusLabels = {
  AGENDADO: 'Aguardando atendimento',
  FALTA: 'Falta',
  REAGENDADO: 'Aguardando atendimento',
  CANCELADO: 'Cancelado',
  ATENDENDO: 'Em atendimento',
  FINALIZADO: 'Atendida',
} satisfies Record<AppointmentStatus, string>

const legendItems = [
  {
    label: 'Aguardando atendimento',
    description: 'Paciente agendado',
    colorClassName: 'bg-appointment-yellow',
    statuses: 'AGENDADO, REAGENDADO',
  },
  {
    label: 'Em atendimento',
    description: 'Atendimento em andamento',
    colorClassName: 'bg-appointment-blue',
    statuses: 'ATENDENDO',
  },
  {
    label: 'Atendida',
    description: 'Atendimento realizado',
    colorClassName: 'bg-appointment-green',
    statuses: 'FINALIZADO',
  },
  {
    label: 'Cancelado',
    description: 'Agendamento cancelado',
    colorClassName: 'bg-appointment-graphite',
    statuses: 'CANCELADO',
  },
  {
    label: 'Falta',
    description: 'Paciente não compareceu',
    colorClassName: 'bg-appointment-red',
    statuses: 'FALTA',
  },
] as const

function currency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value))
}

function capitalize(value: string) {
  return value.charAt(0).toLocaleUpperCase('pt-BR') + value.slice(1)
}

function dayName(date: Date) {
  const weekDay = format(date, 'EEEE', { locale: ptBR }).replace('-feira', '')
  return capitalize(weekDay)
}

function dayDateLabel(date: Date) {
  return `${format(date, 'd')} de ${capitalize(format(date, 'MMMM', { locale: ptBR }))}`
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] ?? value.trim()
}

const DEFAULT_DAY_COLUMN_WIDTH_PX = 320
const CURRENT_HOUR_ACTION_CORNER_SIZE_PX = 72
const APPOINTMENT_CARD_INSET_PX = 4

interface SelectedAgendaCell {
  date: string
  time: string
  unitId: string
  agendaDate: number
  sessionKey: string
}

export function AppointmentsPage() {
  const { selectedDate } = useAppShellDate()
  const isCompactViewport = useCompactViewport()
  const weekStart = useMemo(
    () => startOfWeek(selectedDate, { weekStartsOn: 1 }),
    [selectedDate],
  )
  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart])

  const { sessionQuery, unitsQuery, unitOptions, selectedUnitId, selectedUnitName } =
    useAgendaUnit()
  const session = sessionQuery.data
  const activeUnit = unitOptions.find(
    (unit) => unit.id === selectedUnitId,
  )
  const appointmentsQuery = useGetAppointmentsQuery(
    {
      unitId: selectedUnitId ?? '',
      from: weekStart.toISOString(),
      to: weekEnd.toISOString(),
    },
    { skip: !selectedUnitId },
  )

  const adminCatalogLoading =
    session?.user.role === 'ADMIN' && unitsQuery.isLoading
  const adminCatalogFailed =
    session?.user.role === 'ADMIN' && unitsQuery.isError
  const unitUnavailable =
    session?.user.role === 'ADMIN' &&
    !adminCatalogLoading &&
    !adminCatalogFailed &&
    !selectedUnitId
  const loading =
    sessionQuery.isLoading ||
    adminCatalogLoading ||
    (Boolean(selectedUnitId) &&
      appointmentsQuery.isFetching &&
      !appointmentsQuery.currentData)
  const failed =
    sessionQuery.isError || adminCatalogFailed || appointmentsQuery.isError
  const appointments = appointmentsQuery.currentData ?? []
  const weeklyGrid = useMemo(
    () =>
      isCompactViewport
        ? buildDailyAppointmentGrid(appointments, selectedDate)
        : buildWeeklyAppointmentGrid(appointments, weekStart),
    [appointments, isCompactViewport, selectedDate, weekStart],
  )
  const firstDayColumnRef = useRef<HTMLElement | null>(null)
  const [dayColumnWidth, setDayColumnWidth] = useState(
    DEFAULT_DAY_COLUMN_WIDTH_PX,
  )
  const [hoveredHour, setHoveredHour] = useState<number | null>(null)
  const [hoveredDayHour, setHoveredDayHour] = useState<string | null>(null)
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null)
  const [selectedCell, setSelectedCell] = useState<SelectedAgendaCell | null>(null)
  const [clockNow, setClockNow] = useState(() => new Date())
  const [expandedHourKey, setExpandedHourKey] = useState<string | null>(null)
  const [actionFeedback, setActionFeedback] = useState<{
    unitId: string
    tone: 'success' | 'error'
    message: string
  } | null>(null)
  const [startCurrentHour, startCurrentHourState] =
    useStartCurrentHourMutation()
  const actionToggleRef = useRef<HTMLButtonElement | null>(null)
  const actionContextRef = useRef<string | null>(null)

  const currentHour = useMemo(() => {
    if (!activeUnit?.timeZone) return null
    try {
      return getCurrentHourContext(clockNow, activeUnit.timeZone)
    } catch {
      return null
    }
  }, [activeUnit?.timeZone, clockNow])

  useEffect(() => {
    const updateClock = () => setClockNow(new Date())
    const interval = window.setInterval(updateClock, 15_000)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') updateClock()
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  const currentHourKey = currentHour
    ? `${currentHour.dateKey}-${currentHour.hour}`
    : null

  useEffect(() => {
    setExpandedHourKey(null)
  }, [currentHourKey, selectedDate, selectedUnitId])

  useEffect(() => {
    setSelectedAppointment(null)
    setActionFeedback(null)
    setSelectedCell(null)
  }, [selectedUnitId])

  const sessionKey = session
    ? `${session.tenantId}:${session.user.id}:${session.user.role}`
    : ''
  const agendaDate = selectedDate.getTime()
  const cellContextIsCurrent =
    selectedCell?.unitId === selectedUnitId &&
    selectedCell?.agendaDate === agendaDate &&
    selectedCell?.sessionKey === sessionKey

  useEffect(() => {
    setSelectedCell(null)
  }, [agendaDate, sessionKey])

  useEffect(() => {
    if (!expandedHourKey) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setExpandedHourKey(null)
      actionToggleRef.current?.focus()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [expandedHourKey])

  useEffect(() => {
    const element = firstDayColumnRef.current
    if (!element) return

    const measure = () => {
      const width = element.getBoundingClientRect().width
      if (width > 0) setDayColumnWidth(Math.round(width))
    }

    measure()
    if (typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(measure)
    observer.observe(element)

    return () => observer.disconnect()
  }, [weeklyGrid.length])

  const baseVisualWeeklyGrid = useMemo(
    () =>
      weeklyGrid.map((day) => ({
        ...day,
        appointments: buildVisualAppointmentLayout(
          day,
          dayColumnWidth,
          MINUTE_HEIGHT_PX,
        ),
      })),
    [dayColumnWidth, weeklyGrid],
  )
  const selectedDayKey = format(selectedDate, 'yyyy-MM-dd')
  actionContextRef.current = selectedUnitId && currentHour
    ? `${selectedUnitId}-${selectedDayKey}-${currentHourKey}`
    : null
  const todayKey = format(new Date(), 'yyyy-MM-dd')
  const hasVisibleAppointments = weeklyGrid.some(
    (day) => day.appointments.length > 0,
  )
  const gridColumnsClassName = isCompactViewport
    ? 'grid-cols-[3.75rem_minmax(17rem,1fr)]'
    : 'grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]'
  const hourLabels = Array.from(
    { length: WEEK_GRID_END_HOUR - WEEK_GRID_START_HOUR },
    (_, index) => WEEK_GRID_START_HOUR + index,
  )
  const visualHourRows = useMemo(() => {
    const heights = new Map(hourLabels.map((hour) => [hour, HOUR_HEIGHT_PX]))

    baseVisualWeeklyGrid.forEach((day) => {
      const groups = new Map<number, typeof day.appointments>()

      day.appointments.forEach((appointment) => {
        const group = groups.get(appointment.overlapGroup) ?? []
        group.push(appointment)
        groups.set(appointment.overlapGroup, group)
      })

      groups.forEach((group) => {
        const groupStartMinutes = group[0]?.overlapGroupStartMinutes
        if (
          groupStartMinutes === undefined ||
          groupStartMinutes < WEEK_GRID_START_HOUR * 60 ||
          groupStartMinutes >= WEEK_GRID_END_HOUR * 60 ||
          group[0]?.visualRowCount === 1
        ) {
          return
        }

        const hour = Math.floor(groupStartMinutes / 60)
        const requiredHeight = Math.max(
          ...group.map(
            (appointment) =>
              appointment.visualTopPx +
              appointment.visualHeightPx -
              (hour - WEEK_GRID_START_HOUR) * HOUR_HEIGHT_PX,
          ),
        )
        heights.set(
          hour,
          Math.max(heights.get(hour) ?? HOUR_HEIGHT_PX, requiredHeight),
        )
      })
    })

    let topPx = 0
    return hourLabels.map((hour) => {
      const row = { hour, topPx, heightPx: heights.get(hour) ?? HOUR_HEIGHT_PX }
      topPx += row.heightPx
      return row
    })
  }, [baseVisualWeeklyGrid, hourLabels])
  const gridHeightPx = visualHourRows.reduce(
    (total, row) => total + row.heightPx,
    0,
  )

  const visualWeeklyGrid = useMemo(
    () =>
      baseVisualWeeklyGrid.map((day) => ({
        ...day,
        appointments: day.appointments.map((appointment) => {
          const groupStartMinutes = appointment.overlapGroupStartMinutes
          const hour = Math.floor(groupStartMinutes / 60)
          const row = visualHourRows.find((item) => item.hour === hour)
          const baseGroupTopPx =
            (groupStartMinutes - WEEK_GRID_START_HOUR * 60) * MINUTE_HEIGHT_PX
          const expandedGroupTopPx = row
            ? row.topPx + (groupStartMinutes - hour * 60) * MINUTE_HEIGHT_PX
            : baseGroupTopPx

          return {
            ...appointment,
            visualTopPx:
              expandedGroupTopPx + appointment.visualTopPx - baseGroupTopPx,
          }
        }),
      })),
    [baseVisualWeeklyGrid, visualHourRows],
  )
  const hoveredCellOverlay = useMemo(() => {
    if (!hoveredDayHour) return null

    const separatorIndex = hoveredDayHour.lastIndexOf('-')
    if (separatorIndex < 0) return null

    const dayKey = hoveredDayHour.slice(0, separatorIndex)
    const hour = Number(hoveredDayHour.slice(separatorIndex + 1))
    const dayIndex = visualWeeklyGrid.findIndex((day) => day.key === dayKey)
    const row = visualHourRows.find((item) => item.hour === hour)

    if (dayIndex < 0 || !row) return null

    const columnCount = isCompactViewport ? 1 : 5
    const columnWidthPercent = 100 / columnCount

    return {
      dayKey,
      hour,
      topPx: row.topPx,
      heightPx: row.heightPx,
      leftPercent: dayIndex * columnWidthPercent,
      widthPercent: columnWidthPercent,
    }
  }, [hoveredDayHour, isCompactViewport, visualHourRows, visualWeeklyGrid])
  const maxAppointmentEndPx = visualWeeklyGrid
    .flatMap((day) => day.appointments)
    .reduce(
      (latest, appointment) =>
        Math.max(latest, appointment.visualTopPx + appointment.visualHeightPx),
      (WEEK_GRID_END_MINUTES - WEEK_GRID_START_HOUR * 60) * MINUTE_HEIGHT_PX,
    )
  const matrixHeight = Math.max(
    gridHeightPx,
    maxAppointmentEndPx,
  )

  function retry() {
    void sessionQuery.refetch()
    if (session) void unitsQuery.refetch()
    if (selectedUnitId) void appointmentsQuery.refetch()
  }

  function openAppointmentDetails(appointment: Appointment) {
    setSelectedAppointment(appointment)
  }

  async function startAllInCurrentHour() {
    if (!selectedUnitId || !currentHour || !activeUnit || startCurrentHourState.isLoading) {
      return
    }

    const requestContext = actionContextRef.current
    setActionFeedback(null)

    try {
      const result = await startCurrentHour({
        unitId: selectedUnitId,
        hourStart: currentHour.hourStart,
      }).unwrap()
      if (actionContextRef.current !== requestContext) return
      setExpandedHourKey(null)
      try {
        await appointmentsQuery.refetch().unwrap()
        setActionFeedback({
          unitId: selectedUnitId,
          tone: 'success',
          message:
            result.updatedCount > 0
              ? `${result.updatedCount} atendimento${result.updatedCount === 1 ? '' : 's'} iniciado${result.updatedCount === 1 ? '' : 's'}${result.skippedCount > 0 ? `; ${result.skippedCount} agendamento${result.skippedCount === 1 ? '' : 's'} não alterado${result.skippedCount === 1 ? '' : 's'}` : ''}.`
              : 'Nenhum agendamento foi iniciado.',
        })
      } catch {
        setActionFeedback({
          unitId: selectedUnitId,
          tone: 'error',
          message:
            'Atendimentos iniciados; não foi possível atualizar a agenda.',
        })
      }
    } catch (error) {
      if (actionContextRef.current !== requestContext) return
      setExpandedHourKey(null)
      setActionFeedback({
        unitId: selectedUnitId,
        tone: 'error',
        message: startCurrentHourErrorMessage(error),
      })
    }
  }

  return (
    <>
      <main className="flex min-h-[calc(100vh-5rem)] flex-col gap-1 bg-[#f4f8fa] pb-6">
        <Helmet title="Agendamentos" />
        <header
          data-testid="appointments-header"
          className="flex flex-wrap items-center justify-between gap-5 bg-white px-[clamp(1rem,5vw,6.25rem)] py-5 text-[#20382d] shadow-[0_2px_5px_rgb(0_0_0_/_12%)] max-[720px]:flex-col max-[720px]:items-start max-[720px]:px-4"
        >
          <div className="flex min-w-0 items-center gap-5">
            {!isCompactViewport ? (
              <div
                aria-hidden="true"
                data-testid="appointments-header-icon"
                className="grid size-16 shrink-0 place-items-center rounded-xl bg-brand shadow-[0_8px_18px_rgb(2_177_96_/_22%)]"
              >
                <CalendarDays className="size-8 text-white" />
              </div>
            ) : null}
            <div className="min-w-0">
              <h1 className="text-[clamp(1.35rem,2vw,1.8rem)] font-bold tracking-tight">
                Agendamentos
              </h1>
              <p className="mt-1 text-sm text-[#71877b]">
                {isCompactViewport
                  ? 'Visualize e gerencie os atendimentos do dia.'
                  : 'Visualize e gerencie os atendimentos da semana.'}
              </p>
            </div>
          </div>

          {!isCompactViewport ? (
            <div
              role="group"
              aria-label="Visualização da agenda"
              data-testid="appointments-view-menu"
              className="ml-auto flex shrink-0 items-center gap-1 rounded-[0.8rem] border border-[#e0e9e4] bg-white p-1 shadow-[0_4px_12px_rgb(32_56_45_/_8%)] max-[720px]:ml-0 max-[720px]:w-full"
            >
              <Button
                type="button"
                aria-pressed="true"
                data-state="active"
                data-view="week"
                className="h-12 flex-1 rounded-[0.6rem] bg-brand px-5 text-base text-white shadow-[0_5px_12px_rgb(2_177_96_/_22%)] hover:bg-brand-hover focus-visible:ring-brand max-[720px]:px-3"
              >
                <CalendarRange aria-hidden="true" className="size-5" />
                Semana
              </Button>
              <Button
                type="button"
                aria-pressed="false"
                aria-disabled="true"
                data-view="day"
                className="h-12 flex-1 rounded-[0.6rem] border border-transparent bg-white px-5 text-base text-[#20382d] hover:border-[#dce9e2] hover:bg-brand-muted focus-visible:ring-brand max-[720px]:px-3"
              >
                <CalendarDays aria-hidden="true" className="size-5" />
                Dia
              </Button>
              <Button
                type="button"
                aria-pressed="false"
                aria-disabled="true"
                data-view="list"
                className="h-12 flex-1 rounded-[0.6rem] border border-transparent bg-white px-5 text-base text-[#20382d] hover:border-[#dce9e2] hover:bg-brand-muted focus-visible:ring-brand max-[720px]:px-3"
              >
                <List aria-hidden="true" className="size-5" />
                Lista
              </Button>
            </div>
          ) : null}
        </header>

        {loading ? (
          <Alert role="status" className={feedbackPanelClassName}>
            <LoaderCircle
              aria-hidden="true"
              className="text-brand animate-spin"
            />
            <AlertTitle>Carregando agenda...</AlertTitle>
          </Alert>
        ) : null}

        {failed ? (
          <Alert className={feedbackPanelClassName}>
            <CircleAlert aria-hidden="true" className="text-destructive" />
            <AlertTitle>Não foi possível carregar a agenda.</AlertTitle>
            <AlertDescription>
              <Button type="button" className="mt-2" onClick={retry}>
                Tentar novamente
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {unitUnavailable ? (
          <Alert className={feedbackPanelClassName}>
            <CircleAlert aria-hidden="true" className="text-destructive" />
            <AlertTitle>Unidade inicial indisponível.</AlertTitle>
            <AlertDescription>
              Escolha uma unidade autorizada no topo para visualizar a agenda.
            </AlertDescription>
          </Alert>
        ) : null}

        {actionFeedback && actionFeedback.unitId === selectedUnitId ? (
          <Alert
            role="status"
            className={cn(
              feedbackPanelClassName,
              actionFeedback.tone === 'success'
                ? 'border-[#b7e8d0] bg-[#f0fcf6]'
                : 'border-destructive/20',
            )}
          >
            {actionFeedback.tone === 'success' ? (
              <CheckCircle2 aria-hidden="true" className="text-brand" />
            ) : (
              <CircleAlert aria-hidden="true" className="text-destructive" />
            )}
            <AlertTitle>{actionFeedback.message}</AlertTitle>
          </Alert>
        ) : null}

        {!loading && !failed && !unitUnavailable && !hasVisibleAppointments ? (
          <Card className={`${feedbackPanelClassName} gap-0 shadow-none`}>
            <CardContent className="p-0 text-center">
              {selectedUnitName ? `${selectedUnitName}: ` : null}
              {isCompactViewport
                ? 'Nenhum agendamento neste dia.'
                : 'Nenhum agendamento nesta semana.'}
            </CardContent>
          </Card>
        ) : null}

        {!loading && !failed && !unitUnavailable ? (
          <section
            aria-label={`${isCompactViewport ? 'Agenda do dia' : 'Agenda semanal'}${selectedUnitName ? ` - ${selectedUnitName}` : ''}`}
            data-testid="weekly-appointments"
            data-agenda-mode={isCompactViewport ? 'day' : 'week'}
            className="mx-4 mt-3 overflow-hidden rounded-2xl border border-[#dfe9ef] bg-white shadow-[0_8px_24px_rgb(40_72_91_/_8%)]"
          >
            <div
              data-testid="weekly-appointments-scroll"
              className={cn(
                'overflow-x-auto pb-20 max-[639px]:pb-56 sm:pb-32 lg:pb-20',
                isCompactViewport
                  ? 'pb-24 max-[639px]:pb-24 sm:pb-24'
                  : null,
              )}
            >
              <div className={cn('min-w-[70rem]', isCompactViewport && 'min-w-[22rem]')}>
                <div className={cn('grid border-b border-[#dfe9ef] bg-[#f8fbfd]', gridColumnsClassName)}>
                  <div
                    className="border-r border-[#dfe9ef]"
                    aria-hidden="true"
                  />
                  {weeklyGrid.map((day) => {
                    const isSelected = day.key === selectedDayKey
                    const isToday = day.key === todayKey

                    return (
                      <div
                        key={day.key}
                        role="columnheader"
                        data-testid={`appointments-day-header-${day.key}`}
                        data-selected={isSelected}
                        data-today={isToday}
                        className={cn(
                          'relative flex min-h-[5.5rem] items-center justify-between gap-2 border-r border-[#dfe9ef] px-4 py-3 last:border-r-0',
                          isToday &&
                            'bg-[#d6f3e4] shadow-[inset_0_3px_0_#069b6d]',
                          isSelected &&
                            !isToday &&
                            'bg-[#eef8f3] shadow-[inset_0_0_0_1px_#b8e4cf]',
                        )}
                      >
                        <div className="min-w-0 text-center">
                          <h2
                            id={`appointments-day-${day.key}`}
                            className={cn(
                              'text-lg leading-tight font-bold text-[#17202a]',
                              isToday && 'text-[#075e46]',
                              isSelected && !isToday && 'text-[#355746]',
                            )}
                          >
                            {dayName(day.date)}
                          </h2>
                          <p className="mt-1 text-sm font-semibold text-[#53657a]">
                            {dayDateLabel(day.date)}
                          </p>
                          {isToday ? (
                            <span className="mt-1 inline-flex rounded-full bg-[#069b6d] px-2.5 py-0.5 text-xs font-bold text-white">
                              Hoje
                            </span>
                          ) : null}
                        </div>
                        <CalendarDays
                          aria-label="Calendário"
                          className={cn(
                            'size-6 shrink-0 text-[#069b6d]',
                            isToday && 'text-[#057c59]',
                            isSelected && !isToday && 'text-[#4f8a70]',
                          )}
                        />
                      </div>
                    )
                  })}
                </div>

                <div className={cn('grid', gridColumnsClassName)}>
                  <div
                    data-testid="weekly-appointments-time-ruler"
                    aria-label="Régua de horários da agenda"
                    data-ruler-position={isCompactViewport ? 'sticky' : 'static'}
                    data-ruler-width={
                      isCompactViewport ? 'compact' : 'desktop'
                    }
                    className={cn(
                      'relative w-full border-r border-[#dfe9ef] bg-[#f8fbfd] text-right text-xs font-semibold text-[#53657a]',
                      isCompactViewport && 'sticky left-0 z-[5] bg-[#f8fbfd]',
                    )}
                    style={{
                      minHeight: `${matrixHeight}px`,
                      width: isCompactViewport
                        ? `${COMPACT_TIME_RULER_WIDTH_PX}px`
                        : undefined,
                    }}
                  >
                    {visualHourRows.map((row) => (
                      <div
                        key={row.hour}
                        data-hour={row.hour}
                        data-row-top={row.topPx}
                        data-row-height={row.heightPx}
                        data-hovered={hoveredHour === row.hour}
                        tabIndex={0}
                        onMouseEnter={() => {
                          setHoveredHour(row.hour)
                          setHoveredDayHour(null)
                        }}
                        onMouseLeave={() => {
                          setHoveredHour(null)
                          setHoveredDayHour(null)
                        }}
                        onFocus={() => {
                          setHoveredHour(row.hour)
                          setHoveredDayHour(null)
                        }}
                        onBlur={() => {
                          setHoveredHour(null)
                          setHoveredDayHour(null)
                        }}
                        className={cn(
                          'relative border-b border-[#dfe9ef] pr-2 outline-none transition-colors',
                          hoveredHour === row.hour && 'bg-[#dff7eb]',
                        )}
                        style={{ height: `${row.heightPx}px` }}
                      >
                        <time
                          className={cn(
                            'relative -top-2 inline-block bg-[#f8fbfd] pl-1',
                            hoveredHour === row.hour &&
                              'rounded-sm bg-[#dff7eb] text-[#075e46]',
                          )}
                        >
                          {String(row.hour).padStart(2, '0')}:00
                        </time>
                      </div>
                    ))}
                    <div
                      data-hour={WEEK_GRID_END_HOUR}
                      data-terminal="true"
                      className="pointer-events-none absolute inset-x-0 h-0"
                      style={{ top: `${gridHeightPx}px` }}
                    >
                      <time className="relative -top-2 inline-block bg-[#f8fbfd] pl-1">
                        {String(WEEK_GRID_END_HOUR).padStart(2, '0')}:00
                      </time>
                    </div>
                  </div>

                  <div
                    data-testid="weekly-appointments-matrix"
                    role="grid"
                    aria-label="Matriz horária de agendamentos"
                    className={cn(
                      'relative overflow-visible',
                      isCompactViewport
                        ? 'col-span-1 grid grid-cols-1'
                        : 'col-span-5 grid grid-cols-5',
                    )}
                    style={{ minHeight: `${matrixHeight}px` }}
                  >
                    <div
                      aria-hidden="true"
                      data-testid="weekly-appointments-grid-lines"
                      className="pointer-events-none absolute inset-0 z-[1]"
                    >
                      {visualHourRows.map((row) => (
                        <div
                          key={row.hour}
                          data-testid={`weekly-grid-line-${row.hour}`}
                          className="absolute inset-x-0 border-b border-[#dfe9ef]"
                          style={{ top: `${row.topPx + row.heightPx - 1}px` }}
                        />
                      ))}
                    </div>

                    {visualWeeklyGrid.map((day, dayIndex) => {
                      const isSelected = day.key === selectedDayKey
                      const currentRow = currentHour
                        ? visualHourRows.find(
                            (row) => row.hour === currentHour.hour,
                          )
                        : undefined
                      const isCurrentHourDay =
                        currentHour?.dateKey === day.key && currentRow !== undefined
                      const currentHourAppointments =
                        isCurrentHourDay && currentHour
                          ? day.appointments.filter(
                              (appointment) =>
                                Math.floor(appointment.startMinutes / 60) ===
                                currentHour.hour,
                            )
                          : []
                      const currentHourGroupBottomPx =
                        isCurrentHourDay && currentRow
                          ? Math.max(
                              currentRow.topPx + currentRow.heightPx,
                              ...currentHourAppointments.map(
                                (appointment) =>
                                  appointment.visualTopPx +
                                  appointment.visualHeightPx,
                              ),
                            )
                          : 0
                      const eligibleCount = isCurrentHourDay
                        ? day.appointments.filter(
                            (appointment) =>
                              Math.floor(appointment.startMinutes / 60) ===
                                currentHour?.hour &&
                              (appointment.appointment.status === 'AGENDADO' ||
                                appointment.appointment.status === 'FALTA'),
                          ).length
                        : 0
                      const actionKey = isCurrentHourDay
                        ? `${day.key}-${currentHour?.hour}`
                        : null

                      return (
                        <section
                          key={day.key}
                          ref={dayIndex === 0 ? firstDayColumnRef : undefined}
                          role="region"
                          aria-label={`${dayName(day.date)} - ${format(day.date, 'd')}`}
                          data-testid={`appointments-day-${day.key}`}
                          data-selected={isSelected}
                          data-today={day.key === todayKey}
                          className={cn(
                            'relative z-0 min-w-0 border-r border-[#dfe9ef] last:border-r-0',
                            day.key === todayKey && 'bg-[#f4fcf8]/60',
                            isSelected &&
                              day.key !== todayKey &&
                              'bg-[#f7fcf9]/80',
                          )}
                        >
                          {hourLabels.map((hour) =>
                            (() => {
                              const row = visualHourRows.find(
                                (item) => item.hour === hour,
                              )
                              const cellKey = `${day.key}-${hour}`
                              const time = `${String(hour).padStart(2, '0')}:00`
                              const canOpenPackage =
                                Boolean(session && activeUnit?.timeZone && selectedUnitId) &&
                                !appointmentsQuery.isFetching &&
                                !appointmentsQuery.isError &&
                                isEmptyAppointmentHour(day.appointments, hour) &&
                                isFutureLocalAppointmentTime(
                                  day.key,
                                  time,
                                  activeUnit?.timeZone ?? '',
                                  clockNow,
                                )
                              const isHoveredCell = hoveredDayHour === cellKey
                              return (
                                <div
                                  key={hour}
                                  data-hour={hour}
                                  data-row-top={row?.topPx}
                                  data-row-height={row?.heightPx}
                                  data-hovered={isHoveredCell}
                                  aria-hidden={!canOpenPackage}
                                  onMouseEnter={() => {
                                    setHoveredHour(hour)
                                    setHoveredDayHour(cellKey)
                                  }}
                                  onMouseLeave={() => {
                                    setHoveredHour(null)
                                    setHoveredDayHour(null)
                                  }}
                                  className={cn(
                                    'pointer-events-auto absolute inset-x-0 z-0 border border-transparent transition-colors',
                                    hoveredHour === hour && 'bg-[#dff7eb]/70',
                                    isHoveredCell && 'border-[#6F3CFF]',
                                  )}
                                  style={{
                                    top: `${row?.topPx ?? (hour - WEEK_GRID_START_HOUR) * HOUR_HEIGHT_PX}px`,
                                    height: `${row?.heightPx ?? HOUR_HEIGHT_PX}px`,
                                  }}
                                >
                                  {canOpenPackage ? (
                                    <button
                                      type="button"
                                      data-testid={`appointment-cell-${cellKey}`}
                                      data-hover-action-visible={
                                        hoveredDayHour === cellKey
                                      }
                                      aria-label={`Agendar pacote em ${dayName(day.date)} ${dayDateLabel(day.date)} às ${time} na ${selectedUnitName}`}
                                      className="group absolute inset-0 z-[2] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6F3CFF] focus-visible:outline-offset-[-2px]"
                                      onFocus={() => {
                                        setHoveredHour(hour)
                                        setHoveredDayHour(cellKey)
                                      }}
                                      onBlur={() => {
                                        setHoveredHour(null)
                                        setHoveredDayHour(null)
                                      }}
                                      onClick={() => {
                                        if (
                                          !session ||
                                          !selectedUnitId ||
                                          !activeUnit?.timeZone ||
                                          appointmentsQuery.isFetching ||
                                          appointmentsQuery.isError ||
                                          !isEmptyAppointmentHour(day.appointments, hour) ||
                                          !isFutureLocalAppointmentTime(
                                            day.key,
                                            time,
                                            activeUnit.timeZone,
                                            new Date(),
                                          )
                                        ) return
                                        setSelectedCell({
                                          date: day.key,
                                          time,
                                          unitId: selectedUnitId,
                                          agendaDate,
                                          sessionKey,
                                        })
                                      }}
                                    >
                                      <span
                                        aria-hidden="true"
                                        data-testid="appointment-cell-hover-action"
                                        className={cn(
                                          'pointer-events-none absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#078f58] text-white shadow-[0_6px_14px_rgb(4_92_57_/_28%)] transition-opacity duration-150',
                                          hoveredDayHour === cellKey
                                            ? 'opacity-100'
                                            : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
                                        )}
                                      >
                                        <Plus className="size-5" />
                                      </span>
                                    </button>
                                  ) : null}
                                </div>
                              )
                            })(),
                          )}

                          {isCurrentHourDay &&
                          currentRow &&
                          currentHour &&
                          currentHourAppointments.length > 0 ? (
                            <div
                              aria-hidden="true"
                              data-testid="current-hour-appointment-group"
                              data-day={day.key}
                              data-hour={currentHour.hour}
                              data-appointment-count={
                                currentHourAppointments.length
                              }
                              data-hovered={
                                hoveredDayHour ===
                                `${day.key}-${currentHour.hour}`
                              }
                              className={cn(
                                'pointer-events-none absolute inset-x-0 z-[1] border border-transparent transition-[border-color,box-shadow,filter] duration-[160ms]',
                                hoveredDayHour ===
                                  `${day.key}-${currentHour.hour}` &&
                                  'border-[#6F3CFF] shadow-[0_0_0_1px_rgb(111_60_255_/_28%)]',
                              )}
                              style={{
                                top: `${currentRow.topPx}px`,
                                height: `${currentHourGroupBottomPx - currentRow.topPx}px`,
                              }}
                            />
                          ) : null}

                          {isCurrentHourDay && currentRow && currentHour ? (
                            <div
                              data-testid="start-current-hour-container"
                              data-action-anchor="current-hour-group-bottom-right"
                              className="pointer-events-none absolute right-0 z-[4] size-[72px]"
                              style={{
                                top: `${Math.max(
                                  currentRow.topPx,
                                  currentHourGroupBottomPx -
                                    CURRENT_HOUR_ACTION_CORNER_SIZE_PX,
                                )}px`,
                              }}
                            >
                              <Popover
                                open={expandedHourKey === actionKey}
                                onOpenChange={(open) =>
                                  setExpandedHourKey(open ? actionKey : null)
                                }
                              >
                                <PopoverTrigger asChild>
                                  <Button
                                    type="button"
                                    data-testid="start-current-hour-toggle"
                                    data-button-color="#6F3CFF"
                                    ref={actionToggleRef}
                                    aria-label={`Ações da hora ${String(currentHour.hour).padStart(2, '0')}:00`}
                                    aria-expanded={expandedHourKey === actionKey}
                                    onClick={(event) => {
                                      event.stopPropagation()
                                    }}
                                    className="pointer-events-auto absolute right-0 bottom-0 size-12 rounded-full bg-transparent p-0 text-[#6F3CFF] shadow-none hover:bg-[#6F3CFF]/10 focus-visible:ring-[#6F3CFF]"
                                  >
                                    <Plus
                                      aria-hidden="true"
                                      className="size-8 stroke-[1.5]"
                                    />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                  side="top"
                                  align="end"
                                  sideOffset={8}
                                  collisionPadding={8}
                                  avoidCollisions
                                  data-testid="start-current-hour-surface"
                                  className="z-[60] w-auto min-w-[10rem] p-2"
                                >
                                  <Button
                                    type="button"
                                    data-testid="start-current-hour-action"
                                    disabled={
                                      eligibleCount === 0 ||
                                      startCurrentHourState.isLoading
                                    }
                                    onClick={(event) => {
                                      event.stopPropagation()
                                      void startAllInCurrentHour()
                                    }}
                                    className="h-10 w-full whitespace-nowrap rounded-full bg-[#078f58] px-4 text-sm font-bold text-white shadow-[0_8px_18px_rgb(4_92_57_/_28%)] hover:bg-[#057949] focus-visible:ring-[#078f58]"
                                    aria-label={`Iniciar todos os agendamentos de ${currentHour.hour}:00 nesta unidade`}
                                  >
                                    {startCurrentHourState.isLoading
                                      ? 'Iniciando...'
                                      : 'Iniciar todos'}
                                  </Button>
                                </PopoverContent>
                              </Popover>
                              {eligibleCount === 0 ? (
                                <span className="sr-only">
                                  Nenhum agendamento para iniciar nesta faixa
                                </span>
                              ) : null}
                            </div>
                          ) : null}

                          {day.appointments.map((positioned) => {
                            const statusLabel =
                              appointmentStatusLabels[
                                positioned.appointment.status
                              ]
                            const patientFullName =
                              positioned.appointment.patient.name
                            const appointmentHour = Math.min(
                              Math.max(
                                Math.floor(positioned.startMinutes / 60),
                                WEEK_GRID_START_HOUR,
                              ),
                              WEEK_GRID_END_HOUR,
                            )

                            return (
                              <article
                                key={positioned.appointment.id}
                                data-status={positioned.appointment.status}
                                data-testid={`appointment-${positioned.appointment.id}`}
                                data-top-minutes={positioned.topMinutes}
                                data-height-minutes={positioned.heightMinutes}
                                data-lane={positioned.lane}
                                data-lane-count={positioned.laneCount}
                                data-visual-row={positioned.visualRow}
                                data-visual-column={positioned.visualColumn}
                                data-visual-row-count={
                                  positioned.visualRowCount
                                }
                                data-visual-column-count={
                                  positioned.visualColumnCount
                                }
                                data-card-inset-px={APPOINTMENT_CARD_INSET_PX}
                                data-hover-hour={appointmentHour}
                                data-density={
                                  positioned.laneCount > 2
                                    ? 'compact'
                                    : 'regular'
                                }
                                aria-label={`${patientFullName}, ${positioned.appointment.service.name}, ${positioned.localTime}, ${statusLabel}`}
                                title={`${patientFullName} — ${positioned.appointment.service.name} — ${statusLabel}`}
                                role="button"
                                tabIndex={0}
                                onClick={() =>
                                  openAppointmentDetails(positioned.appointment)
                                }
                                onKeyDown={(event) => {
                                  if (
                                    event.key === 'Enter' ||
                                    event.key === ' '
                                  ) {
                                    event.preventDefault()
                                    openAppointmentDetails(
                                      positioned.appointment,
                                    )
                                  }
                                }}
                                onMouseEnter={() => {
                                  setHoveredHour(appointmentHour)
                                  setHoveredDayHour(
                                    `${positioned.dateKey}-${appointmentHour}`,
                                  )
                                }}
                                onMouseLeave={() => {
                                  setHoveredHour(null)
                                  setHoveredDayHour(null)
                                }}
                                className={cn(
                                  'absolute z-[2] flex min-w-0 flex-col justify-center gap-0.5 overflow-hidden rounded-[0.35rem] border border-white/80 leading-tight shadow-[0_4px_10px_rgb(32_32_36_/_16%)] transition-[transform,box-shadow,filter] duration-[160ms] hover:z-[3] hover:-translate-y-0.5 hover:saturate-[1.04] hover:shadow-[0_8px_16px_rgb(32_32_36_/_22%)]',
                                  positioned.laneCount > 2
                                    ? 'px-1 py-1 text-xs'
                                    : 'px-2 py-1.5 text-sm',
                                  appointmentStatusClassNames[
                                    positioned.appointment.status
                                  ],
                                )}
                                style={{
                                  top: `${positioned.visualTopPx + APPOINTMENT_CARD_INSET_PX}px`,
                                  height: `${Math.max(positioned.visualHeightPx - APPOINTMENT_CARD_INSET_PX * 2, 1)}px`,
                                  left: `calc(${positioned.visualColumn * (100 / Math.max(positioned.visualColumnCount, 1))}% + ${APPOINTMENT_CARD_INSET_PX}px)`,
                                  width: `calc(${100 / Math.max(positioned.visualColumnCount, 1)}% - ${APPOINTMENT_CARD_INSET_PX * 2}px)`,
                                }}
                              >
                                <time
                                  dateTime={positioned.appointment.startsAt}
                                  className="sr-only"
                                >
                                  {positioned.localTime}
                                </time>
                                <strong className="truncate text-[0.9rem] font-bold">
                                  {firstName(patientFullName)}
                                </strong>
                                <span className="truncate">
                                  {positioned.appointment.service.name}
                                </span>
                                <span className="sr-only">{statusLabel}</span>
                                <span className="sr-only">
                                  {positioned.appointment.status}
                                </span>
                                <span className="sr-only">
                                  {positioned.appointment.durationMinutes} min
                                </span>
                                <span className="sr-only">
                                  {currency(positioned.appointment.price)}
                                </span>
                              </article>
                            )
                          })}
                        </section>
                      )
                    })}

                    {hoveredCellOverlay ? (
                      <div
                        aria-hidden="true"
                        data-testid="weekly-appointments-hover-border"
                        data-hover-day={hoveredCellOverlay.dayKey}
                        data-hover-hour={hoveredCellOverlay.hour}
                        className="pointer-events-none absolute z-[5] box-border border border-[#6F3CFF] transition-[top,left,width,height] duration-100"
                        style={{
                          top: `${hoveredCellOverlay.topPx}px`,
                          height: `${hoveredCellOverlay.heightPx}px`,
                          left: `${hoveredCellOverlay.leftPercent}%`,
                          width: `${hoveredCellOverlay.widthPercent}%`,
                        }}
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {isCompactViewport ? (
              <div
                data-testid="appointments-legend"
                data-legend-position="fixed"
                data-legend-density="compact"
                data-legend-reserved-space="true"
                className="pointer-events-none fixed right-4 bottom-4 z-40 pb-[env(safe-area-inset-bottom)]"
              >
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      data-testid="appointments-status-toggle"
                      aria-label="Status"
                      aria-controls="appointments-status-list"
                      className="pointer-events-auto h-11 rounded-full border-[#dce8e1] bg-white px-4 text-[#20382d] shadow-[0_8px_18px_rgb(32_56_45_/_18%)] hover:bg-[#edf8f2] hover:text-[#143f32]"
                    >
                      Status
                      <ChevronDown aria-hidden="true" className="size-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    id="appointments-status-list"
                    data-testid="appointments-status-list"
                    aria-label="Legenda dos estados da agenda"
                    align="end"
                    side="top"
                    sideOffset={8}
                    collisionPadding={8}
                    className="w-[min(22rem,calc(100vw-2rem))] max-h-[min(28rem,calc(100vh-8rem))] overflow-y-auto p-3"
                  >
                    <ul className="grid gap-3">
                      {legendItems.map((item) => (
                        <li
                          key={item.label}
                          data-statuses={item.statuses}
                          className="flex min-w-0 items-start gap-3"
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'mt-0.5 size-8 shrink-0 rounded-md shadow-inner',
                              item.colorClassName,
                            )}
                          />
                          <span className="min-w-0">
                            <strong className="block text-sm font-bold leading-tight text-[#20382d]">
                              {item.label}
                            </strong>
                            <span className="block text-xs leading-tight text-[#718196]">
                              {item.description}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </PopoverContent>
                </Popover>
              </div>
            ) : (
              <aside
                aria-label="Legenda dos estados da agenda"
                data-testid="appointments-legend"
                data-legend-position="fixed"
                data-legend-density="compact"
                data-legend-reserved-space="true"
                className="fixed right-0 bottom-0 left-0 z-40 min-w-0 border-t border-[#dfe9ef] bg-white/95 px-4 py-3 shadow-[0_-6px_14px_rgb(40_72_91_/_10%)] backdrop-blur min-[981px]:left-[var(--app-sidebar-width)]"
              >
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {legendItems.map((item) => (
                    <li key={item.label} className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'size-8 shrink-0 rounded-md shadow-inner',
                          item.colorClassName,
                        )}
                      />
                      <span className="min-w-0">
                        <strong className="block text-xs font-bold leading-tight text-[#20382d]">
                          {item.label}
                        </strong>
                        <span className="block text-xs leading-tight text-[#718196]">
                          {item.description}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </section>
        ) : null}
      </main>
      <AppointmentDetailsDialog
        appointment={selectedAppointment?.unitId === selectedUnitId ? selectedAppointment : null}
        open={Boolean(selectedAppointment && selectedAppointment.unitId === selectedUnitId)}
        onOpenChange={(open) => {
          if (!open) setSelectedAppointment(null)
        }}
        onStatusUpdated={setSelectedAppointment}
      />
      {selectedCell && cellContextIsCurrent && session ? (
        <PackageAppointmentDialog
          session={session}
          open
          onOpenChange={(open) => {
            if (!open) setSelectedCell(null)
          }}
          initialSlot={selectedCell}
        />
      ) : null}
    </>
  )
}
