import { useEffect, useState, type FormEvent } from 'react'

import type { ServiceOption, UnitOption } from '@/@types/appointment'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import type { PackageWeekDay } from '../api/packages'
import { formatPackageDescription } from '../model/package-description'
import {
  packageFormSchema,
  packageWeekDays,
  type PackageFormValues,
} from '../model/package-form-schema'

const weekDayLabels: Record<PackageWeekDay, string> = {
  MONDAY: 'Segunda',
  TUESDAY: 'Terça',
  WEDNESDAY: 'Quarta',
  THURSDAY: 'Quinta',
  FRIDAY: 'Sexta',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
}

export function emptyPackageForm(): PackageFormValues {
  return {
    unitId: '',
    serviceId: '',
    totalSessions: '10',
    totalPrice: '',
    weekDays: [],
    allowWeekDayEdit: false,
    replicate: false,
    replicateToUnitIds: [],
  }
}

interface PackageFormModalProps {
  open: boolean
  isEditing: boolean
  initialValues?: PackageFormValues
  units: UnitOption[]
  services: ServiceOption[]
  catalogsLoading?: boolean
  catalogsError?: boolean
  isSaving?: boolean
  detailLoading?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: PackageFormValues) => void
}

export function PackageFormModal({
  open,
  isEditing,
  initialValues,
  units,
  services,
  catalogsLoading = false,
  catalogsError = false,
  isSaving = false,
  detailLoading = false,
  onOpenChange,
  onSubmit,
}: PackageFormModalProps) {
  const [form, setForm] = useState<PackageFormValues>(
    initialValues ?? emptyPackageForm(),
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setForm(initialValues ?? emptyPackageForm())
    setFieldErrors({})
  }, [initialValues, open])

  const selectedUnit = units.find((unit) => unit.id === form.unitId)
  const selectedService = services.find((service) => service.id === form.serviceId)
  const otherUnits = units.filter((unit) => unit.id !== form.unitId)
  const description = formatPackageDescription({
    totalSessions: form.totalSessions as string,
    serviceName: selectedService?.name,
    weekDays: form.weekDays,
    unitCode: selectedUnit?.code,
  })
  const sessionsTooFew =
    form.weekDays.length > 0 &&
    Number(form.totalSessions) < form.weekDays.length
  const sessionsError = sessionsTooFew
    ? 'Total de sessões não pode ser menor que a frequência semanal.'
    : fieldErrors.totalSessions
  const legacyDays = (['SATURDAY', 'SUNDAY'] as const).filter((day) =>
    form.weekDays.includes(day),
  )
  const policyUnavailable =
    isEditing && typeof initialValues?.allowWeekDayEdit !== 'boolean'

  function toggleDay(day: PackageWeekDay) {
    setForm((current) => ({
      ...current,
      weekDays: current.weekDays.includes(day)
        ? current.weekDays.filter((value) => value !== day)
        : [...current.weekDays, day],
    }))
    setFieldErrors((current) => ({ ...current, weekDays: '' }))
  }

  function chooseUnit(unitId: string) {
    setForm((current) => ({
      ...current,
      unitId,
      replicateToUnitIds: current.replicateToUnitIds.filter(
        (id) => id !== unitId,
      ),
    }))
    setFieldErrors((current) => ({ ...current, unitId: '', replicateToUnitIds: '' }))
  }

  function toggleDestination(unitId: string) {
    setForm((current) => ({
      ...current,
      replicateToUnitIds: current.replicateToUnitIds.includes(unitId)
        ? current.replicateToUnitIds.filter((id) => id !== unitId)
        : [...current.replicateToUnitIds, unitId],
    }))
    setFieldErrors((current) => ({ ...current, replicateToUnitIds: '' }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = packageFormSchema.safeParse(form)
    const errors: Record<string, string> = parsed.success
      ? {}
      : Object.fromEntries(
          Object.entries(parsed.error.flatten().fieldErrors).map(
            ([field, messages]) => [field, messages?.[0] ?? 'Revise este campo.'],
          ),
        )

    if (form.unitId && !selectedUnit?.code?.trim()) {
      errors.unitId = 'A unidade selecionada não possui código disponível.'
    }
    if (form.replicate) {
      const invalidDestination = form.replicateToUnitIds.find(
        (id) => !otherUnits.some((unit) => unit.id === id && unit.code?.trim()),
      )
      if (invalidDestination) {
        errors.replicateToUnitIds =
          'Uma unidade de destino não possui código disponível ou não está autorizada.'
      }
    }

    if (!parsed.success || Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }
    setFieldErrors({})
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar pacote' : 'Novo pacote'}</DialogTitle>
          <DialogDescription>
            Configure sessões, dias semanais e valor total por unidade.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0 md:col-span-2">
            <Label htmlFor="package-description">Descrição</Label>
            <Input
              id="package-description"
              readOnly
              value={description ?? ''}
              placeholder="Selecione unidade, serviço e dias para gerar a descrição."
              className="mt-1 w-full min-w-0"
            />
            {description ? (
              <p className="mt-1 break-words text-sm text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="package-unit">Unidade</Label>
            <select
              id="package-unit"
              aria-label="Unidade do pacote"
              aria-invalid={Boolean(fieldErrors.unitId)}
              className="mt-1 h-10 w-full rounded-md border bg-background px-3"
              value={form.unitId}
              onChange={(event) => chooseUnit(event.target.value)}
              disabled={catalogsLoading || isEditing}
            >
              <option value="">Selecione</option>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}{unit.code ? ` (${unit.code})` : ''}
                </option>
              ))}
            </select>
            {fieldErrors.unitId ? (
              <p className="mt-1 text-sm text-destructive" role="alert">
                {fieldErrors.unitId}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="package-service">Serviço</Label>
            <select
              id="package-service"
              aria-label="Serviço do pacote"
              aria-invalid={Boolean(fieldErrors.serviceId)}
              className="mt-1 h-10 w-full rounded-md border bg-background px-3"
              value={form.serviceId}
              onChange={(event) =>
                setForm((current) => ({ ...current, serviceId: event.target.value }))
              }
              disabled={catalogsLoading}
            >
              <option value="">Selecione</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
            {fieldErrors.serviceId ? (
              <p className="mt-1 text-sm text-destructive" role="alert">
                {fieldErrors.serviceId}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="package-sessions">Total de sessões</Label>
            <Input
              id="package-sessions"
              aria-invalid={Boolean(sessionsError)}
              type="number"
              min="1"
              value={form.totalSessions as string}
              onChange={(event) => {
                setForm((current) => ({
                  ...current,
                  totalSessions: event.target.value,
                }))
                setFieldErrors((current) => ({ ...current, totalSessions: '' }))
              }}
            />
            {sessionsError ? (
              <p className="mt-1 text-sm text-destructive" role="alert">
                {sessionsError}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="package-price">Valor total</Label>
            <Input
              id="package-price"
              aria-invalid={Boolean(fieldErrors.totalPrice)}
              inputMode="decimal"
              value={form.totalPrice}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  totalPrice: event.target.value,
                }))
              }
              placeholder="400.00"
            />
            {fieldErrors.totalPrice ? (
              <p className="mt-1 text-sm text-destructive" role="alert">
                {fieldErrors.totalPrice}
              </p>
            ) : null}
          </div>

          <fieldset className="md:col-span-2">
            <legend className="font-medium">
              Dias da semana ({form.weekDays.length} por semana)
            </legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {packageWeekDays.map((day) => (
                <label key={day} className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={form.weekDays.includes(day)}
                    onChange={() => toggleDay(day)}
                  />
                  {weekDayLabels[day]}
                </label>
              ))}
              {(['SATURDAY', 'SUNDAY'] as const).map((day) => (
                <label key={day} className="flex items-center gap-1 text-sm">
                  <input type="checkbox" checked={form.weekDays.includes(day)} disabled readOnly />
                  {weekDayLabels[day]}
                </label>
              ))}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Pacotes disponíveis apenas de segunda a sexta.
            </p>
            {legacyDays.map((day) => (
              <Button
                key={day}
                type="button"
                variant="outline"
                size="sm"
                className="mr-2 mt-2"
                onClick={() => toggleDay(day)}
              >
                Remover {weekDayLabels[day]}
              </Button>
            ))}
            {fieldErrors.weekDays ? (
              <p className="mt-1 text-sm text-destructive" role="alert">
                {fieldErrors.weekDays}
              </p>
            ) : null}
          </fieldset>

          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input
              type="checkbox"
              checked={Boolean(form.allowWeekDayEdit)}
              disabled={policyUnavailable}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  allowWeekDayEdit: event.target.checked,
                }))
              }
            />
            Permitir edição dos dias da semana no agendamento
          </label>
          {policyUnavailable ? (
            <p className="text-sm text-destructive md:col-span-2" role="alert">
              A política de edição dos dias deste pacote está indisponível. Atualize os dados.
            </p>
          ) : null}

          {!isEditing ? (
            <fieldset className="md:col-span-2">
              <legend className="font-medium">Replicação</legend>
              <label className="mt-2 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.replicate}
                  disabled={catalogsLoading || catalogsError || otherUnits.length === 0}
                  onChange={(event) => {
                    const checked = event.target.checked
                    setForm((current) => ({
                      ...current,
                      replicate: checked,
                      replicateToUnitIds: checked ? current.replicateToUnitIds : [],
                    }))
                    setFieldErrors((current) => ({ ...current, replicateToUnitIds: '' }))
                  }}
                />
                Replicar para outras unidades
              </label>
              {catalogsError ? (
                <p className="mt-1 text-sm text-destructive" role="alert">
                  Não foi possível carregar as unidades. Tente novamente.
                </p>
              ) : otherUnits.length === 0 && form.unitId ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  Não há outra unidade disponível para replicação.
                </p>
              ) : null}
              {form.replicate ? (
                <div className="mt-2 flex flex-wrap gap-3">
                  {otherUnits.map((unit) => (
                    <label key={unit.id} className="flex items-center gap-1 text-sm">
                      <input
                        type="checkbox"
                        checked={form.replicateToUnitIds.includes(unit.id)}
                        disabled={!unit.code?.trim()}
                        onChange={() => toggleDestination(unit.id)}
                      />
                      {unit.name} ({unit.code || 'código indisponível'})
                    </label>
                  ))}
                </div>
              ) : null}
              {fieldErrors.replicateToUnitIds ? (
                <p className="mt-1 text-sm text-destructive" role="alert">
                  {fieldErrors.replicateToUnitIds}
                </p>
              ) : null}
            </fieldset>
          ) : null}

          <DialogFooter className="md:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSaving || detailLoading || catalogsLoading || catalogsError || sessionsTooFew || policyUnavailable}
            >
              {isEditing ? 'Salvar alterações' : 'Salvar pacote'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
