import { useEffect, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import type { ServiceOfferingFilters } from '@/@types/service'

interface ServiceTableFilterProps {
  value: ServiceOfferingFilters
  disabled?: boolean
  onApply: (value: ServiceOfferingFilters) => void
  onClear: () => void
}

export function ServiceTableFilter({
  value,
  disabled = false,
  onApply,
  onClear,
}: ServiceTableFilterProps) {
  const [draft, setDraft] = useState<ServiceOfferingFilters>(value)

  useEffect(() => {
    setDraft(value)
  }, [value])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onApply({
      ...draft,
      name: draft.name?.trim() || undefined,
    })
  }

  function handleClear() {
    setDraft({})
    onClear()
  }

  return (
    <form
      aria-label="Filtros de serviços oferecidos"
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-xl border bg-white p-4 lg:grid-cols-4"
    >
      <label className="text-sm">
        Nome
        <Input
          aria-label="Nome"
          value={draft.name ?? ''}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              name: event.target.value || undefined,
            }))
          }
          disabled={disabled}
        />
      </label>

      <label className="text-sm">
        Duração (minutos)
        <Input
          aria-label="Duração em minutos"
          type="number"
          min="1"
          max="480"
          value={draft.durationMinutes ?? ''}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              durationMinutes: event.target.value
                ? Number(event.target.value)
                : undefined,
            }))
          }
          disabled={disabled}
        />
      </label>

      <label className="text-sm">
        Capacidade
        <Input
          aria-label="Capacidade"
          type="number"
          min="1"
          max="10"
          value={draft.capacity ?? ''}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              capacity: event.target.value
                ? Number(event.target.value)
                : undefined,
            }))
          }
          disabled={disabled}
        />
      </label>

      <div className="flex flex-wrap items-end gap-2">
        <Button type="submit" disabled={disabled}>
          Filtrar
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleClear}
          disabled={disabled}
        >
          Limpar filtros
        </Button>
      </div>
    </form>
  )
}
