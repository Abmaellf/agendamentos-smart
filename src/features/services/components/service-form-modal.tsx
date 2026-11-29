import { useEffect, useState, type FormEvent } from 'react'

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

import {
  serviceOfferingFormSchema,
  type ServiceOfferingFormValues,
} from '../model/service-form-schema'

export function emptyServiceOfferingForm(): ServiceOfferingFormValues {
  return {
    name: '',
    durationMinutes: '60',
    price: '',
    capacity: '1',
  }
}

interface ServiceFormModalProps {
  open: boolean
  isEditing: boolean
  initialValues?: ServiceOfferingFormValues
  isSaving?: boolean
  detailLoading?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ServiceOfferingFormValues) => void
}

export function ServiceFormModal({
  open,
  isEditing,
  initialValues,
  isSaving = false,
  detailLoading = false,
  onOpenChange,
  onSubmit,
}: ServiceFormModalProps) {
  const [form, setForm] = useState<ServiceOfferingFormValues>(
    initialValues ?? emptyServiceOfferingForm(),
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setForm(initialValues ?? emptyServiceOfferingForm())
    setFieldErrors({})
  }, [initialValues, open])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = serviceOfferingFormSchema.safeParse(form)

    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors
      setFieldErrors(
        Object.fromEntries(
          Object.entries(errors).map(([field, messages]) => [
            field,
            messages?.[0] ?? 'Revise este campo.',
          ]),
        ),
      )
      return
    }

    setFieldErrors({})
    onSubmit(parsed.data)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Editar serviço' : 'Novo serviço'}
          </DialogTitle>
          <DialogDescription>
            Configure nome, duração, preço padrão e capacidade do serviço.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="service-offering-name">Nome</Label>
            <Input
              id="service-offering-name"
              aria-label="Nome"
              aria-invalid={Boolean(fieldErrors.name)}
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
            />
            {fieldErrors.name ? (
              <p className="mt-1 text-sm text-destructive">{fieldErrors.name}</p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="service-offering-duration">Duração em minutos</Label>
            <Input
              id="service-offering-duration"
              aria-label="Duração em minutos"
              aria-invalid={Boolean(fieldErrors.durationMinutes)}
              type="number"
              min="1"
              max="480"
              value={String(form.durationMinutes)}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  durationMinutes: event.target.value,
                }))
              }
            />
            {fieldErrors.durationMinutes ? (
              <p className="mt-1 text-sm text-destructive">
                {fieldErrors.durationMinutes}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="service-offering-price">Preço padrão</Label>
            <Input
              id="service-offering-price"
              aria-label="Preço padrão"
              aria-invalid={Boolean(fieldErrors.price)}
              inputMode="decimal"
              placeholder="150.00"
              value={form.price}
              onChange={(event) =>
                setForm((current) => ({ ...current, price: event.target.value }))
              }
            />
            {fieldErrors.price ? (
              <p className="mt-1 text-sm text-destructive">{fieldErrors.price}</p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="service-offering-capacity">Capacidade</Label>
            <Input
              id="service-offering-capacity"
              aria-label="Capacidade"
              aria-invalid={Boolean(fieldErrors.capacity)}
              type="number"
              min="1"
              max="10"
              value={String(form.capacity)}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  capacity: event.target.value,
                }))
              }
            />
            {fieldErrors.capacity ? (
              <p className="mt-1 text-sm text-destructive">
                {fieldErrors.capacity}
              </p>
            ) : null}
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || detailLoading}>
              {isEditing ? 'Salvar alterações' : 'Salvar serviço'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
