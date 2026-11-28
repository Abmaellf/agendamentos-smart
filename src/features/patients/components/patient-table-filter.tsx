import { RotateCcw, Search } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import type {
  PatientFilters,
  PatientStatus,
  PatientTableFilterProps,
} from '@/@types/patient'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const ALL = 'ALL'

interface FilterDraft {
  name: string
  unitId: string
  status: PatientStatus | typeof ALL
}

function draftFrom(value: PatientFilters): FilterDraft {
  return {
    name: value.name,
    unitId: value.unitId ?? ALL,
    status: value.status ?? ALL,
  }
}

export function PatientTableFilter({
  value,
  units,
  unitsLoading,
  disabled = false,
  onApply,
  onClear,
}: PatientTableFilterProps) {
  const [draft, setDraft] = useState<FilterDraft>(() => draftFrom(value))

  useEffect(() => {
    setDraft(draftFrom(value))
  }, [value])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onApply({
      name: draft.name.trim(),
      unitId: draft.unitId === ALL ? undefined : draft.unitId,
      status: draft.status === ALL ? undefined : draft.status,
    })
  }

  function handleClear() {
    setDraft({ name: '', unitId: ALL, status: ALL })
    onClear()
  }

  return (
    <form
      aria-label="Filtros de pacientes"
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-xl border bg-white p-4 lg:grid-cols-[minmax(240px,1fr)_minmax(200px,0.7fr)_minmax(180px,0.6fr)_auto_auto]"
    >
      <label className="relative">
        <span className="sr-only">Nome do paciente</span>
        <Search
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          aria-hidden="true"
        />
        <Input
          aria-label="Nome do paciente"
          value={draft.name}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              name: event.target.value,
            }))
          }
          placeholder="Nome do paciente..."
          className="h-11 pl-9"
          disabled={disabled}
        />
      </label>

      <label className="text-sm">
        Unidade
        <select
          className="mt-1 h-11 w-full rounded-md border bg-background px-3 text-sm"
          aria-label="Unidade do paciente"
          value={draft.unitId}
          onChange={(event) =>
            setDraft((current) => ({ ...current, unitId: event.target.value }))
          }
          disabled={disabled || unitsLoading}
        >
          <option value={ALL}>
            {unitsLoading ? 'Carregando...' : 'Todas as unidades'}
          </option>
          {units.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.name}
            </option>
          ))}
        </select>
      </label>

      <label className="text-sm">
        Situação
        <select
          className="mt-1 h-11 w-full rounded-md border bg-background px-3 text-sm"
          aria-label="Situação do paciente"
          value={draft.status}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              status: event.target.value as PatientStatus | typeof ALL,
            }))
          }
          disabled={disabled}
        >
          <option value={ALL}>Todas as situações</option>
          <option value="ATIVO">Ativo</option>
          <option value="INATIVO">Inativo</option>
        </select>
      </label>

      <Button type="submit" variant="secondary" disabled={disabled}>
        <Search aria-hidden="true" />
        Filtrar
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={handleClear}
        disabled={disabled}
      >
        <RotateCcw aria-hidden="true" />
        Limpar filtros
      </Button>
    </form>
  )
}
