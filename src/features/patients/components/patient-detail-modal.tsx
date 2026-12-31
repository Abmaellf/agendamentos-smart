import { Ban, CheckCircle2, Pencil, UserRound, X } from 'lucide-react'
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
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('pt-BR').format(date)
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
        className="max-h-[92dvh] w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-3xl border-emerald-200 p-0 shadow-2xl sm:max-w-4xl"
      >
        <DialogHeader className="bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-600 px-5 py-6 text-left text-white sm:px-9 sm:py-8">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 sm:size-16">
              <UserRound className="size-8" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 border-l border-white/60 pl-4 sm:pl-6">
              <DialogDescription className="text-sm text-emerald-50 sm:text-base">
                Detalhes do paciente
              </DialogDescription>
              <DialogTitle className="mt-1 break-words text-2xl leading-tight font-bold text-white sm:text-4xl">
                {patient?.name ?? 'Paciente selecionado'}
              </DialogTitle>
            </div>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 shrink-0 rounded-xl border border-white/50 text-white hover:bg-white/15 hover:text-white"
                aria-label="Fechar detalhe do paciente"
              >
                <X className="size-6" aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-7 px-5 pt-7 pb-10 sm:px-9 sm:pt-8 sm:pb-9">
          {isLoading ? (
            <div className="space-y-4" role="status">
              <span className="sr-only">Carregando detalhe do paciente...</span>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : null}

          {isError ? (
            <p className="text-sm text-red-700" role="alert">
              Não foi possível carregar o detalhe deste paciente.
            </p>
          ) : null}

          {!isLoading && !isError && patient ? (
            <>
              <dl className="grid gap-x-10 gap-y-6 text-base sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-slate-600">Código</dt>
                  <dd className="mt-1 break-words text-lg font-semibold text-slate-950">
                    {patient.code == null ? '—' : String(patient.code).padStart(4, '0')}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-600">Situação</dt>
                  <dd className="mt-1">
                    <PatientStatusBadge
                      status={patient.status}
                      className="rounded-full px-3 py-1 text-sm [&>svg]:size-4"
                    />
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-600">Data de cadastro</dt>
                  <dd className="mt-1 text-lg font-semibold text-slate-950">
                    {patient.createdAt ? formatDate(patient.createdAt) : '—'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-slate-600">Unidades vinculadas</dt>
                  <dd className="mt-1 break-words text-lg font-semibold text-slate-950">
                    {unitLabel(patient.unitIds ?? [], unitNames)}
                  </dd>
                </div>
              </dl>

              {history}

              <div className="flex flex-col gap-3 border-t border-emerald-200 pt-6 sm:flex-row sm:flex-wrap">
                {canManage ? (
                  <>
                    <Button
                      type="button"
                      className="min-h-12 bg-emerald-700 px-5 text-white hover:bg-emerald-800"
                      onClick={(event) => onEdit(patient, event.currentTarget)}
                    >
                      <Pencil aria-hidden="true" />
                      Editar paciente
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className={patient.status === 'ATIVO'
                        ? 'min-h-12 border-red-600 px-5 text-red-700 hover:bg-red-50 hover:text-red-800'
                        : 'min-h-12 border-emerald-600 px-5 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800'}
                      disabled={statusUpdating}
                      onClick={() => onToggleStatus(patient)}
                    >
                      {patient.status === 'ATIVO'
                        ? <Ban aria-hidden="true" />
                        : <CheckCircle2 aria-hidden="true" />}
                      {patient.status === 'ATIVO' ? 'Inativar' : 'Ativar'} paciente
                    </Button>
                  </>
                ) : null}
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="min-h-12 px-5 sm:ml-auto">
                    <X aria-hidden="true" />
                    Fechar
                  </Button>
                </DialogClose>
              </div>
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
