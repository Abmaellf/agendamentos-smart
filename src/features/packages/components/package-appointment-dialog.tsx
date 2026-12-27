import { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { CalendarDays, Check, ChevronDown, Clock3 } from 'lucide-react'

import type { AppointmentSession } from '@/@types/appointment'
import { FormField } from '@/components/form-field'
import { SearchableSelect } from '@/components/searchable-select'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  useGetAppointmentPatientsQuery,
  useGetProfessionalsQuery,
  useGetUnitsQuery,
} from '@/features/appointments/api/appointments'
import { isFutureLocalAppointmentTime } from '@/features/appointments/model/agenda-cell'
import { cn } from '@/lib/utils'

import {
  useConfirmPackageAppointmentMutation,
  usePreviewPackageAppointmentMutation,
} from '../api/package-appointments'
import {
  useGetServicePackagesQuery,
  type PackageWeekDay,
} from '../api/packages'
import {
  businessWeekDays as packageBusinessWeekDays,
  packageDisplayDescription,
} from '../model/package-description'

const days: ReadonlyArray<{ value: PackageWeekDay; label: string }> = [
  { value: 'MONDAY', label: 'Segunda' },
  { value: 'TUESDAY', label: 'Terça' },
  { value: 'WEDNESDAY', label: 'Quarta' },
  { value: 'THURSDAY', label: 'Quinta' },
  { value: 'FRIDAY', label: 'Sexta' },
  { value: 'SATURDAY', label: 'Sábado' },
  { value: 'SUNDAY', label: 'Domingo' },
]
const businessWeekDays: ReadonlySet<PackageWeekDay> = new Set(packageBusinessWeekDays)

const timeOptions = Array.from(
  { length: 14 },
  (_, index) => `${String(7 + index).padStart(2, '0')}:00`,
)

const controlClassName =
  'h-11 w-full rounded-xl border border-[#dce8e1] bg-white px-3 text-sm text-[#20382d] shadow-sm outline-none transition focus-visible:border-[#078f58] focus-visible:ring-2 focus-visible:ring-[#078f58]/20 disabled:bg-[#f4f8f6] disabled:text-[#71877b]'

const requiredLabelClassName =
  "after:ml-1 after:text-[#d62839] after:content-['*']"

const pastTimeMessage =
  'O horário informado já passou. Escolha uma data e hora futuras.'

function formatPreviewDate(date: string) {
  const [year, month, day] = date.split('-')
  if (!year || !month || !day) return date
  return `${day}/${month}/${year}`
}

function maskDateInput(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8)

  if (digits.length <= 2) return digits
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

function parseDateInput(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value)
  if (!match) return ''

  const [, day, month, year] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return ''
  }

  return `${year}-${month}-${day}`
}

function appointmentErrorData(error: unknown) {
  if (!error || typeof error !== 'object' || !('data' in error)) return null
  const data = error.data
  return data && typeof data === 'object' ? data : null
}

function appointmentErrorMessage(error: unknown, fallback: string) {
  const data = appointmentErrorData(error)
  if (data && 'code' in data) {
    if (data.code === 'APPOINTMENT_IN_THE_PAST') return pastTimeMessage
    if (data.code === 'STALE_PACKAGE_PREVIEW') {
      return 'A prévia está desatualizada. Atualize os dados e gere uma nova prévia.'
    }
  }
  if (data && 'message' in data && typeof data.message === 'string') {
    return data.message.trim() || fallback
  }
  return fallback
}

function isStalePackagePreviewError(error: unknown) {
  const data = appointmentErrorData(error)
  return data && 'code' in data && data.code === 'STALE_PACKAGE_PREVIEW'
}

function isValidWeekDaySet(weekDays: PackageWeekDay[]) {
  return (
    weekDays.length >= 1 &&
    weekDays.length <= 5 &&
    new Set(weekDays).size === weekDays.length &&
    weekDays.every((day) => businessWeekDays.has(day))
  )
}

function sameWeekDaySet(a: PackageWeekDay[], b: PackageWeekDay[]) {
  return a.length === b.length && a.every((day) => b.includes(day))
}

interface PackageTimePickerProps {
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
  id?: string
  'aria-describedby'?: string
}

const PackageTimePicker = forwardRef<HTMLButtonElement, PackageTimePickerProps>(
  function PackageTimePicker(
    {
      value,
      onValueChange,
      disabled = false,
      id,
      'aria-describedby': ariaDescribedBy,
    },
    ref,
  ) {
    const [open, setOpen] = useState(false)
    const options = timeOptions

    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls="package-time-options"
            aria-haspopup="listbox"
            aria-describedby={ariaDescribedBy}
            disabled={disabled}
            className={cn(
              controlClassName,
              'flex items-center justify-between text-left',
              !value && 'text-[#71877b]',
            )}
          >
            <span>{value || 'Selecione o horário'}</span>
            <span className="flex items-center gap-2 text-[#087f52]">
              <Clock3 aria-hidden="true" className="size-5" />
              <ChevronDown aria-hidden="true" className="size-4" />
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[min(24rem,calc(100vw-3rem))] rounded-xl border-[#dce8e1] p-3 shadow-[0_12px_30px_rgb(32_56_45_/_16%)]"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#71877b]">
              Horários disponíveis
            </p>
            <span className="text-xs text-[#71877b]">
              Somente horas inteiras
            </span>
          </div>
          <div
            id="package-time-options"
            data-testid="package-time-options"
            role="listbox"
            aria-label="Horários disponíveis"
            className="grid max-h-64 grid-cols-4 gap-2 overflow-y-auto"
          >
            {options.map((option) => (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={option === value}
                data-time={option}
                className={cn(
                  'flex h-9 items-center justify-center rounded-lg border border-[#dce8e1] bg-white text-sm font-semibold text-[#20382d] transition hover:border-[#078f58] hover:bg-[#effaf4] focus-visible:ring-2 focus-visible:ring-[#078f58]/30',
                  option === value &&
                    'border-[#078f58] bg-[#078f58] text-white hover:bg-[#057949]',
                )}
                onClick={() => {
                  onValueChange(option)
                  setOpen(false)
                }}
              >
                {option === value ? (
                  <Check aria-hidden="true" className="mr-1 size-3.5" />
                ) : null}
                {option}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    )
  },
)

interface PackageAppointmentDialogProps {
  session: AppointmentSession
  defaultDate?: string
  className?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  initialSlot?: {
    date: string
    time: string
    unitId: string
  }
}

export function PackageAppointmentDialog({
  session,
  defaultDate,
  className,
  open: controlledOpen,
  onOpenChange,
  initialSlot,
}: PackageAppointmentDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const [unitId, setUnitId] = useState(initialSlot?.unitId ?? '')
  const [patientId, setPatientId] = useState('')
  const [packageId, setPackageId] = useState('')
  const initialStartDate = initialSlot?.date ?? defaultDate ?? ''
  const [startDate, setStartDate] = useState(initialStartDate)
  const [startDateInput, setStartDateInput] = useState(() =>
    formatPreviewDate(initialStartDate),
  )
  const [time, setTime] = useState(initialSlot?.time ?? '')
  const [professionalId, setProfessionalId] = useState('')
  const [effectiveWeekDays, setEffectiveWeekDays] = useState<PackageWeekDay[]>(
    [],
  )
  const [previewRequestKey, setPreviewRequestKey] = useState<string | null>(
    null,
  )
  const [actionError, setActionError] = useState('')
  const [clockNow, setClockNow] = useState(() => new Date())
  const confirmationKeys = useRef(new Map<string, string>())
  const startDateInputIsInvalid =
    startDateInput.length === 10 && !parseDateInput(startDateInput)

  const unitIsReadOnly = session.user.role === 'BASIC'
  const unitsQuery = useGetUnitsQuery(undefined, { skip: !open })
  const selectedUnit = unitsQuery.data?.find(
    (unit) => unit.id === unitId && unit.tenantId === session.tenantId,
  )
  const effectiveUnitId = selectedUnit?.id ?? ''
  const patientsQuery = useGetAppointmentPatientsQuery(effectiveUnitId, {
    skip: !open || !effectiveUnitId,
  })
  const packagesQuery = useGetServicePackagesQuery(
    {
      active: true,
      unitId: effectiveUnitId || undefined,
      page: 0,
      size: 100,
    },
    { skip: !open || !effectiveUnitId },
  )
  const packageItems = packagesQuery.data?.content ?? []
  const selectedPackage = packageItems.find((item) => item.id === packageId)
  const hasExplicitWeekDayPolicy =
    typeof selectedPackage?.allowWeekDayEdit === 'boolean'
  const sourceDaysValid =
    Boolean(selectedPackage) &&
    isValidWeekDaySet(selectedPackage?.weekDays ?? []) &&
    Number.isInteger(selectedPackage?.totalSessions) &&
    (selectedPackage?.totalSessions ?? 0) >=
      (selectedPackage?.weekDays.length ?? 0)
  const effectiveDaysValid =
    Boolean(selectedPackage) &&
    hasExplicitWeekDayPolicy &&
    sourceDaysValid &&
    isValidWeekDaySet(effectiveWeekDays) &&
    effectiveWeekDays.length <= (selectedPackage?.totalSessions ?? 0) &&
    (selectedPackage?.allowWeekDayEdit === true ||
      sameWeekDaySet(effectiveWeekDays, selectedPackage?.weekDays ?? []))
  const professionalsQuery = useGetProfessionalsQuery(
    selectedPackage?.serviceId ?? '',
    { skip: !open || !selectedPackage },
  )
  const [preview, previewState] = usePreviewPackageAppointmentMutation()
  const [confirm, confirmState] = useConfirmPackageAppointmentMutation()

  const unitOptions = useMemo(
    () =>
      unitsQuery.data
        ?.filter((unit) => unit.tenantId === session.tenantId)
        .map((unit) => ({ id: unit.id, label: unit.name })) ?? [],
    [session.tenantId, unitsQuery.data],
  )
  const patientOptions = useMemo(
    () =>
      patientsQuery.data?.map((patient) => ({
        id: patient.id,
        label: patient.name,
      })) ?? [],
    [patientsQuery.data],
  )
  const availablePackages = useMemo(
    () =>
      packageItems.filter(
        (item) => item.active && item.unitId === effectiveUnitId,
      ),
    [effectiveUnitId, packageItems],
  )
  const packageOptions = useMemo(
    () =>
      availablePackages.map((item) => ({
        id: item.id,
        label: `${packageDisplayDescription(item)} — ${item.totalSessions} sessões`,
      })),
    [availablePackages],
  )
  const professionalOptions = useMemo(
    () => [
      { id: '', label: 'Sem profissional' },
      ...(professionalsQuery.data?.map((professional) => ({
        id: professional.id,
        label: professional.name,
      })) ?? []),
    ],
    [professionalsQuery.data],
  )
  const basicUnitUnavailable =
    unitIsReadOnly &&
    unitsQuery.isSuccess &&
    !unitOptions.some((unit) => unit.id === session.activeUnitId)
  const initialUnitUnavailable =
    Boolean(initialSlot) &&
    unitsQuery.isSuccess &&
    Boolean(unitId) &&
    !selectedUnit
  const hasUnit = Boolean(effectiveUnitId) && !basicUnitUnavailable
  const timingCanBeEvaluated = Boolean(selectedUnit?.timeZone)
  const timingValid =
    !initialSlot ||
    !timingCanBeEvaluated ||
    Boolean(
      selectedUnit?.timeZone &&
        isFutureLocalAppointmentTime(
          startDate,
          time,
          selectedUnit.timeZone,
          clockNow,
        ),
    )
  const currentRequestKey = JSON.stringify({
    unitId: effectiveUnitId,
    patientId,
    packageId,
    startDate,
    time,
    professionalId: professionalId || null,
    effectiveWeekDays,
    packageDefinition: selectedPackage ?? null,
  })
  const previewIsCurrent =
    Boolean(previewState.data) &&
    previewRequestKey === currentRequestKey &&
    effectiveDaysValid &&
    timingValid &&
    previewState.data?.unitId === effectiveUnitId &&
    previewState.data?.patientId === patientId &&
    previewState.data?.packageId === packageId

  useEffect(() => {
    if (!open || !initialSlot) return
    const updateClock = () => setClockNow(new Date())
    const interval = window.setInterval(updateClock, 15_000)
    document.addEventListener('visibilitychange', updateClock)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', updateClock)
    }
  }, [open, initialSlot])

  useEffect(() => {
    if (!controlledOpen || !initialSlot) return
    setUnitId(initialSlot.unitId)
    setPatientId('')
    setPackageId('')
    setStartDate(initialSlot.date)
    setStartDateInput(formatPreviewDate(initialSlot.date))
    setTime(initialSlot.time)
    setProfessionalId('')
    setEffectiveWeekDays([])
    setPreviewRequestKey(null)
    setActionError('')
    setClockNow(new Date())
    previewState.reset()
  }, [
    controlledOpen,
    initialSlot?.date,
    initialSlot?.time,
    initialSlot?.unitId,
  ])

  useEffect(() => {
    if (!open || !unitIsReadOnly || !unitsQuery.isSuccess) return

    const hasActiveUnit = unitOptions.some(
      (unit) => unit.id === session.activeUnitId,
    )
    setUnitId(hasActiveUnit ? session.activeUnitId : '')
  }, [
    open,
    session.activeUnitId,
    unitIsReadOnly,
    unitOptions,
    unitsQuery.isSuccess,
  ])

  function resetPreview() {
    previewState.reset()
    setPreviewRequestKey(null)
    setActionError('')
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setUnitId(initialSlot?.unitId ?? '')
      setPatientId('')
      setPackageId('')
      const nextStartDate = initialSlot?.date ?? defaultDate ?? ''
      setStartDate(nextStartDate)
      setStartDateInput(formatPreviewDate(nextStartDate))
      setTime(initialSlot?.time ?? '')
      setProfessionalId('')
      setEffectiveWeekDays([])
      setClockNow(new Date())
      resetPreview()
    }
    if (controlledOpen === undefined) setInternalOpen(nextOpen)
    else onOpenChange?.(nextOpen)
  }

  function changeUnit(nextUnitId: string) {
    setUnitId(nextUnitId)
    setPatientId('')
    setPackageId('')
    setProfessionalId('')
    setEffectiveWeekDays([])
    resetPreview()
  }

  function changePatient(nextPatientId: string) {
    setPatientId(nextPatientId)
    resetPreview()
  }

  function choosePackage(nextPackageId: string) {
    const item = availablePackages.find((value) => value.id === nextPackageId)
    setPackageId(nextPackageId)
    setProfessionalId('')
    setEffectiveWeekDays(item?.weekDays ?? [])
    resetPreview()
  }

  async function simulate() {
    if (
      !hasUnit ||
      !packageId ||
      !patientId ||
      !startDate ||
      !time ||
      !effectiveDaysValid
    ) {
      return
    }
    if (
      initialSlot &&
      selectedUnit?.timeZone &&
      !isFutureLocalAppointmentTime(
        startDate,
        time,
        selectedUnit.timeZone,
        new Date(),
      )
    ) {
      setClockNow(new Date())
      setPreviewRequestKey(null)
      setActionError(pastTimeMessage)
      return
    }

    const request = {
      unitId: effectiveUnitId,
      patientId,
      packageId,
      startDate,
      time,
      professionalId: professionalId || null,
      effectiveWeekDays,
    }
    const requestKey = currentRequestKey
    setPreviewRequestKey(null)
    try {
      await preview(request).unwrap()
      setPreviewRequestKey(requestKey)
    } catch (error) {
      const message = appointmentErrorMessage(
        error,
        'Não foi possível gerar a prévia.',
      )
      setActionError(message)
      toast.error(message)
    }
  }

  async function submit() {
    if (
      initialSlot &&
      (!selectedUnit?.timeZone ||
        !isFutureLocalAppointmentTime(
          startDate,
          time,
          selectedUnit.timeZone,
          new Date(),
        ))
    ) {
      setClockNow(new Date())
      setPreviewRequestKey(null)
      setActionError(pastTimeMessage)
      return
    }
    if (
      !previewIsCurrent ||
      !effectiveDaysValid ||
      !previewState.data ||
      confirmState.isLoading
    )
      return

    try {
      const requestKey = currentRequestKey
      const idempotencyKey =
        confirmationKeys.current.get(requestKey) ?? crypto.randomUUID()
      confirmationKeys.current.set(requestKey, idempotencyKey)
      await confirm({
        data: {
          packageId,
          patientId,
          unitId: effectiveUnitId,
          startDate,
          time,
          professionalId: professionalId || null,
          effectiveWeekDays,
        },
        fingerprint: previewState.data.fingerprint,
        idempotencyKey,
      }).unwrap()
      confirmationKeys.current.delete(requestKey)
      toast.success('Agendamentos do pacote criados.')
      handleOpenChange(false)
    } catch (error) {
      if (isStalePackagePreviewError(error)) {
        resetPreview()
        void packagesQuery.refetch()
      }
      const message = appointmentErrorMessage(
        error,
        'Não foi possível confirmar o pacote.',
      )
      setActionError(message)
      toast.error(message)
    }
  }

  const isLoading =
    unitsQuery.isLoading ||
    patientsQuery.isLoading ||
    packagesQuery.isLoading ||
    professionalsQuery.isLoading
  const catalogsError =
    unitsQuery.isError ||
    patientsQuery.isError ||
    packagesQuery.isError ||
    professionalsQuery.isError
  const previewDisabled =
    !hasUnit ||
    !patientId ||
    !packageId ||
    !startDate ||
    !time ||
    !effectiveDaysValid ||
    !timingValid ||
    isLoading ||
    catalogsError ||
    previewState.isLoading

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {controlledOpen === undefined ? (
        <DialogTrigger asChild>
          <Button
            type="button"
            aria-label="Agendamento de Pacotes"
            className={cn(
              'h-11 rounded-xl border-[#143f32] bg-[#143f32] px-4 text-white shadow-sm hover:bg-[#0d3026] hover:text-white focus-visible:ring-[#78c85e]',
              className,
            )}
          >
            Agendamentos
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-3xl">
        <div className="px-6 pt-6 pb-5 pr-14">
          <DialogHeader className="flex-row items-start gap-3 space-y-0 text-left">
            <div
              aria-hidden="true"
              className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#078f58] text-white shadow-[0_8px_18px_rgb(2_143_88_/_24%)]"
            >
              <CalendarDays className="size-6" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-xl font-bold text-[#17202a]">
                Agendamento de Pacotes
              </DialogTitle>
              <DialogDescription className="mt-2 max-w-2xl leading-relaxed text-[#718196]">
                Este fluxo usa os mesmos dados de horário do agendamento manual.
                Quando o pacote permitir, os dias podem ser ajustados apenas
                para esta contratação.
              </DialogDescription>
            </div>
          </DialogHeader>
        </div>

        <div
          data-testid="package-appointment-form"
          className="grid gap-5 border-t border-[#e4ece8] px-6 py-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Unidade"
              labelClassName={requiredLabelClassName}
              className="sm:col-span-2"
            >
              <SearchableSelect
                options={unitOptions}
                loading={unitsQuery.isLoading}
                placeholder="Selecione a unidade"
                searchPlaceholder="Buscar unidade"
                emptyLabel="Nenhuma unidade disponível."
                className={controlClassName}
                value={effectiveUnitId}
                disabled={unitIsReadOnly || basicUnitUnavailable}
                onValueChange={changeUnit}
              />
            </FormField>

            <FormField label="Paciente" labelClassName={requiredLabelClassName}>
              <SearchableSelect
                options={patientOptions}
                loading={patientsQuery.isLoading}
                placeholder={
                  hasUnit
                    ? 'Selecione o paciente'
                    : 'Selecione a unidade primeiro'
                }
                searchPlaceholder="Buscar paciente"
                emptyLabel="Nenhum paciente disponível para esta unidade."
                className={controlClassName}
                value={patientId}
                disabled={!hasUnit || patientsQuery.isError}
                onValueChange={changePatient}
              />
            </FormField>

            <FormField label="Pacote" labelClassName={requiredLabelClassName}>
              <SearchableSelect
                options={packageOptions}
                loading={packagesQuery.isLoading}
                placeholder={
                  hasUnit
                    ? 'Selecione o pacote'
                    : 'Selecione a unidade primeiro'
                }
                searchPlaceholder="Buscar pacote"
                emptyLabel="Nenhum pacote disponível para esta unidade."
                className={controlClassName}
                value={packageId}
                disabled={!hasUnit || packagesQuery.isError}
                onValueChange={choosePackage}
              />
            </FormField>

            <FormField
              label="Data inicial"
              labelClassName={requiredLabelClassName}
              error={
                startDateInputIsInvalid
                  ? 'Informe uma data válida no formato dd/mm/aaaa.'
                  : undefined
              }
            >
              <input
                aria-label="Data inicial"
                className={controlClassName}
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="dd/mm/aaaa"
                value={startDateInput}
                aria-invalid={startDateInputIsInvalid}
                onChange={(event) => {
                  const nextInput = maskDateInput(event.target.value)
                  const nextStartDate = parseDateInput(nextInput)

                  setStartDateInput(nextInput)
                  setStartDate(nextStartDate)
                  resetPreview()
                }}
              />
            </FormField>

            <FormField label="Horário" labelClassName={requiredLabelClassName}>
              <PackageTimePicker
                value={time}
                onValueChange={(nextTime) => {
                  setTime(nextTime)
                  resetPreview()
                }}
              />
            </FormField>

            <FormField
              label="Profissional (opcional)"
              className="sm:col-span-2"
            >
              <SearchableSelect
                options={professionalOptions}
                loading={professionalsQuery.isLoading}
                placeholder="Sem profissional"
                searchPlaceholder="Buscar profissional"
                emptyLabel="Nenhum profissional disponível."
                className={controlClassName}
                value={professionalId}
                disabled={!selectedPackage || professionalsQuery.isError}
                onValueChange={(nextProfessionalId) => {
                  setProfessionalId(nextProfessionalId)
                  resetPreview()
                }}
              />
            </FormField>
          </div>

          {basicUnitUnavailable ? (
            <p
              role="alert"
              className="rounded-lg bg-[#fff1f1] px-3 py-2 text-sm text-[#a61b2b]"
            >
              A unidade da sua sessão não está disponível para este fluxo.
            </p>
          ) : null}

          {initialUnitUnavailable ? (
            <p
              role="alert"
              className="rounded-lg bg-[#fff1f1] px-3 py-2 text-sm text-[#a61b2b]"
            >
              A unidade da agenda não está disponível para este fluxo.
            </p>
          ) : null}

          {initialSlot &&
          timingCanBeEvaluated &&
          startDate &&
          time &&
          !timingValid ? (
            <p
              role="alert"
              className="rounded-lg bg-[#fff1f1] px-3 py-2 text-sm text-[#a61b2b]"
            >
              O horário informado já passou. Escolha uma data e hora futuras.
            </p>
          ) : null}
          {actionError && timingValid ? (
            <p
              role="alert"
              className="rounded-lg bg-[#fff1f1] px-3 py-2 text-sm text-[#a61b2b]"
            >
              {actionError}
            </p>
          ) : null}

          {hasUnit && patientsQuery.isSuccess && patientOptions.length === 0 ? (
            <p className="text-sm text-[#718196]">
              Nenhum paciente disponível para esta unidade.
            </p>
          ) : null}

          {hasUnit && packagesQuery.isSuccess && packageOptions.length === 0 ? (
            <p className="text-sm text-[#718196]">
              Nenhum pacote disponível para esta unidade.
            </p>
          ) : null}

          {selectedPackage && !hasExplicitWeekDayPolicy ? (
            <div className="rounded-lg bg-[#fff1f1] px-3 py-2 text-sm text-[#a61b2b]">
              <p role="alert">
                A política de edição dos dias deste pacote está indisponível.
                Atualize os dados antes de gerar a prévia.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void packagesQuery.refetch()}
              >
                Atualizar pacotes
              </Button>
            </div>
          ) : null}

          {selectedPackage && !sourceDaysValid ? (
            <p
              role="alert"
              className="rounded-lg bg-[#fff1f1] px-3 py-2 text-sm text-[#a61b2b]"
            >
              Este pacote contém dias ou frequência incompatíveis com as regras
              atuais. Solicite uma nova definição válida.
            </p>
          ) : null}

          {selectedPackage &&
          sourceDaysValid &&
          effectiveWeekDays.length > selectedPackage.totalSessions ? (
            <p
              role="alert"
              className="rounded-lg bg-[#fff1f1] px-3 py-2 text-sm text-[#a61b2b]"
            >
              Total de sessões não pode ser menor que a frequência semanal.
            </p>
          ) : null}

          <fieldset className="grid gap-3 border-t border-[#e4ece8] pt-4">
            <legend
              className={cn(
                'text-sm font-semibold text-[#20382d]',
                requiredLabelClassName,
              )}
            >
              Dias efetivos
            </legend>
            <div className="flex flex-wrap gap-x-5 gap-y-3">
              {days.map((day) => (
                <label
                  key={day.value}
                  className="flex items-center gap-2 text-sm font-medium text-[#20382d]"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-[#078f58]"
                    checked={effectiveWeekDays.includes(day.value)}
                    disabled={
                      !selectedPackage ||
                      !sourceDaysValid ||
                      !hasExplicitWeekDayPolicy ||
                      !selectedPackage.allowWeekDayEdit ||
                      !businessWeekDays.has(day.value)
                    }
                    onChange={(event) => {
                      setEffectiveWeekDays((current) =>
                        event.target.checked
                          ? [...current, day.value]
                          : current.filter((value) => value !== day.value),
                      )
                      resetPreview()
                    }}
                  />
                  {day.label}
                </label>
              ))}
            </div>
            {selectedPackage &&
            hasExplicitWeekDayPolicy &&
            !selectedPackage.allowWeekDayEdit ? (
              <p className="text-sm text-[#718196]">
                Os dias da semana são fixos neste pacote.
              </p>
            ) : null}
            <p className="text-sm text-[#718196]">
              Pacotes disponíveis apenas de segunda a sexta.
            </p>
          </fieldset>

          {isLoading ? (
            <p role="status" className="text-sm text-[#718196]">
              Carregando opções...
            </p>
          ) : null}
          {catalogsError ? (
            <p
              role="alert"
              className="rounded-lg bg-[#fff1f1] px-3 py-2 text-sm text-[#a61b2b]"
            >
              Não foi possível carregar as opções. Tente novamente.
            </p>
          ) : null}

          {previewState.data && previewIsCurrent ? (
            <section
              aria-label="Prévia do pacote"
              data-testid="package-preview"
              className="grid gap-3 rounded-xl border border-[#b8e4cf] bg-[#f2fcf6] p-4"
            >
              <div>
                <p className="text-sm font-bold text-[#075e46]">
                  Prévia da contratação
                </p>
                <p className="mt-1 text-sm text-[#355746]">
                  {previewState.data.sessions.length} sessões ·{' '}
                  {formatPreviewDate(previewState.data.firstDate)} até{' '}
                  {formatPreviewDate(previewState.data.lastDate)}
                </p>
              </div>
              <ul className="grid gap-1 text-sm text-[#355746] sm:grid-cols-2">
                {previewState.data.sessions.map((item) => (
                  <li key={item.sequence}>
                    {item.sequence}. {formatPreviewDate(item.date)} às {item.time}
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                onClick={() => void submit()}
                disabled={confirmState.isLoading || !timingValid}
                className="w-full bg-[#078f58] text-white hover:bg-[#057949]"
              >
                {confirmState.isLoading
                  ? 'Confirmando...'
                  : 'Confirmar agendamentos'}
              </Button>
            </section>
          ) : null}
        </div>

        <DialogFooter className="border-t border-[#e4ece8] px-6 py-5 sm:flex-col sm:justify-stretch">
          <Button
            type="button"
            onClick={() => void simulate()}
            disabled={previewDisabled}
            data-testid="generate-package-preview"
            className="h-11 w-full rounded-xl bg-[#078f58] text-white shadow-[0_8px_18px_rgb(2_143_88_/_20%)] hover:bg-[#057949]"
          >
            <CalendarDays aria-hidden="true" className="size-5" />
            {previewState.isLoading ? 'Gerando...' : 'Gerar prévia'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
