import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'

import type { UnitOption } from '@/@types/appointment'
import type { PatientListItem, UpdatePatientInput } from '@/@types/patient'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

interface PatientEditModalProps {
  open: boolean
  patient: PatientListItem | null
  units: UnitOption[]
  isLoading?: boolean
  isSaving?: boolean
  history?: ReactNode
  onOpenChange: (open: boolean) => void
  onSubmit: (data: UpdatePatientInput) => void
}

interface PatientEditForm {
  name: string
  unitIds: string[]
}

export function PatientEditModal({
  open,
  patient,
  units,
  isLoading = false,
  isSaving = false,
  history,
  onOpenChange,
  onSubmit,
}: PatientEditModalProps) {
  const [form, setForm] = useState<PatientEditForm>({ name: '', unitIds: [] })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return

    setForm({
      name: patient?.name ?? '',
      unitIds: patient?.unitIds ?? [],
    })
    setError(null)
  }, [open, patient])

  function toggleUnit(unitId: string, checked: boolean) {
    setForm((current) => ({
      ...current,
      unitIds: checked
        ? [...new Set([...current.unitIds, unitId])]
        : current.unitIds.filter((value) => value !== unitId),
    }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = form.name.trim()

    if (!name) {
      setError('Nome é obrigatório.')
      return
    }

    if (form.unitIds.length === 0) {
      setError('Selecione pelo menos uma unidade.')
      return
    }

    setError(null)
    onSubmit({ name, unitIds: form.unitIds })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar paciente</DialogTitle>
          <DialogDescription>
            Atualize o nome e as unidades vinculadas ao paciente.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <p role="status">Carregando dados do paciente...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="edit-patient-name" className="text-sm font-medium">
                Nome
              </label>
              <Input
                id="edit-patient-name"
                aria-label="Nome"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                disabled={isSaving}
              />
            </div>

            <fieldset className="space-y-2" disabled={isSaving}>
              <legend className="text-sm font-medium">Unidades</legend>
              {units.length ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {units.map((unit) => (
                    <label
                      key={unit.id}
                      className="flex cursor-pointer items-center gap-3 rounded-md border p-3 hover:bg-emerald-50"
                    >
                      <input
                        type="checkbox"
                        checked={form.unitIds.includes(unit.id)}
                        onChange={(event) =>
                          toggleUnit(unit.id, event.target.checked)
                        }
                      />
                      <span className="text-sm font-medium">{unit.name}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Nenhuma unidade autorizada foi encontrada.
                </p>
              )}
            </fieldset>

            {history}

            {error ? (
              <p className="text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSaving || !patient}>
                {isSaving ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : null}
                {isSaving ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
