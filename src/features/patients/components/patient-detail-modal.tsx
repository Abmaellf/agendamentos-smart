import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import type { PatientListItem } from '@/@types/patient'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'

import { PatientStatusBadge } from './patients-status-badge'

interface PatientDetailModalProps {
  open: boolean
  patient: PatientListItem | null
  unitNames: ReadonlyMap<string, string>
  isLoading?: boolean
  isError?: boolean
  statusUpdating?: boolean
  canManage?: boolean
  history?: ReactNode
  onOpenChange: (open: boolean) => void
  onEdit: (patient: PatientListItem, trigger: HTMLElement) => void
  onToggleStatus: (patient: PatientListItem) => void
}

function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('pt-BR').format(date)
}

function unitLabel(unitIds: string[], unitNames: ReadonlyMap<string, string>) {
  const names = unitIds
    .map((unitId) => unitNames.get(unitId))
    .filter((name): name is string => Boolean(name))

  return names.length ? names.join(', ') : '—'
}

export function PatientDetailModal({
  open,
  patient,
  unitNames,
  isLoading = false,
  isError = false,
  statusUpdating = false,
  canManage = false,
  history,
  onOpenChange,
  onEdit,
  onToggleStatus,
}: PatientDetailModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto sm:max-w-2xl xl:max-w-[560px]"
      >
        <DialogHeader className="pr-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogDescription>Detalhe do paciente</DialogDescription>
              <DialogTitle className="mt-1">
                {patient?.name ?? 'Paciente selecionado'}
              </DialogTitle>
            </div>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fechar detalhe do paciente"
              >
                <X aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="mt-2 space-y-3" role="status">
            <span className="sr-only">Carregando detalhe do paciente...</span>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : null}

        {isError ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            Não foi possível carregar o detalhe deste paciente.
          </p>
        ) : null}

        {!isLoading && !isError && patient ? (
          <div className="space-y-5">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Código</dt>
                <dd className="font-medium">
                  {String(patient.code).padStart(4, '0')}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Situação</dt>
                <dd>
                  <PatientStatusBadge status={patient.status} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Data de cadastro</dt>
                <dd className="font-medium">{formatDate(patient.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Unidades vinculadas</dt>
                <dd className="font-medium">
                  {unitLabel(patient.unitIds, unitNames)}
                </dd>
              </div>
            </dl>

            {history}

            <div className="flex flex-wrap gap-2 border-t pt-4">
              {canManage ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(event) => onEdit(patient, event.currentTarget)}
                  >
                    Editar paciente
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={statusUpdating}
                    onClick={() => onToggleStatus(patient)}
                  >
                    {patient.status === 'ATIVO' ? 'Inativar' : 'Ativar'} paciente
                  </Button>
                </>
              ) : null}
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Fechar
                </Button>
              </DialogClose>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
