import type { AppointmentStatus } from '@/@types/appointment'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CalendarDays, X } from 'lucide-react'
import type {
  PackageContractDetail,
  PackageContractSummary,
} from '../api/package-contracts'

interface PackageContractAppointmentsModalProps {
  open: boolean
  contract: PackageContractSummary | null
  data?: PackageContractDetail
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onOpenChange: (open: boolean) => void
}

const statusPresentation: Record<AppointmentStatus, { label: string; stripe: string; badge: string }> = {
  AGENDADO: {
    label: 'Aguardando atendimento',
    stripe: 'border-l-amber-500',
    badge: 'bg-amber-400 text-amber-950',
  },
  ATENDENDO: {
    label: 'Em atendimento',
    stripe: 'border-l-blue-600',
    badge: 'bg-blue-600 text-white',
  },
  FINALIZADO: {
    label: 'Atendida',
    stripe: 'border-l-emerald-600',
    badge: 'bg-emerald-600 text-white',
  },
  CANCELADO: {
    label: 'Cancelado',
    stripe: 'border-l-slate-800',
    badge: 'bg-slate-800 text-white',
  },
  FALTA: {
    label: 'Falta',
    stripe: 'border-l-orange-600',
    badge: 'bg-orange-600 text-white',
  },
  REAGENDADO: {
    label: 'Reagendado',
    stripe: 'border-l-slate-500',
    badge: 'bg-slate-200 text-slate-800',
  },
}

function dateLabel(value: string) {
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : 'Data indisponível'
}

export function PackageContractAppointmentsModal({
  open,
  contract,
  data,
  isFetching,
  isError,
  onRetry,
  onOpenChange,
}: PackageContractAppointmentsModalProps) {
  const selectedData = data?.contract.id === contract?.id ? data : undefined
  const description = selectedData?.contract.description || contract?.description || 'Descrição da contratação indisponível'
  const totalSessions = selectedData?.contract.totalSessions ?? contract?.totalSessions

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92dvh] w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-3xl border-slate-200 p-0 shadow-2xl sm:max-w-4xl"
      >
        <DialogHeader className="bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-600 px-5 py-7 text-left text-white sm:px-9">
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="break-words text-2xl leading-tight font-bold text-white sm:text-4xl">
              Atendimentos do pacote
            </DialogTitle>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 shrink-0 rounded-xl text-white hover:bg-white/15 hover:text-white"
                aria-label="Fechar atendimentos do pacote"
              >
                <X className="size-7" aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="min-w-0 space-y-6 px-5 py-6 sm:px-9 sm:py-8">
          <div className="min-w-0 space-y-1">
            <DialogDescription className="break-words text-lg font-semibold text-slate-700 sm:text-2xl">
              {description}
            </DialogDescription>
            {totalSessions != null ? (
              <p className="text-base text-slate-600 sm:text-lg">
                {totalSessions} atendimento(s) contratado(s)
              </p>
            ) : null}
          </div>

          {isError ? (
            <div className="space-y-3" role="alert">
              <p>Não foi possível carregar os atendimentos deste pacote.</p>
              <Button type="button" variant="outline" onClick={onRetry}>
                Tentar novamente
              </Button>
            </div>
          ) : isFetching && !selectedData ? (
            <p role="status">Carregando atendimentos...</p>
          ) : selectedData ? (
            selectedData.appointments.length ? (
              <ol className="space-y-3">
                {[...selectedData.appointments]
                  .sort((a, b) => a.sequence - b.sequence)
                  .map((appointment) => {
                    const presentation = statusPresentation[appointment.status] ?? {
                      label: 'Indisponível',
                      stripe: 'border-l-stone-300',
                      badge: 'bg-stone-100 text-stone-800',
                    }
                    return (
                      <li
                        key={appointment.id}
                        className={`min-w-0 rounded-xl border border-slate-300 border-l-[6px] bg-white p-4 shadow-sm ${presentation.stripe}`}
                      >
                        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 break-words text-base text-slate-950 sm:text-lg">
                              <CalendarDays className="size-5 shrink-0 text-slate-700" aria-hidden="true" />
                              <span>Atendimento {appointment.sequence} · {dateLabel(appointment.date)} às {appointment.time.slice(0, 5)}</span>
                            </p>
                            <p className="mt-1 text-sm text-slate-700 sm:text-base">
                              Status: {presentation.label}
                            </p>
                          </div>
                          <span className={`self-start rounded-full px-4 py-2 text-sm font-semibold sm:shrink-0 sm:self-center ${presentation.badge}`}>
                            {presentation.label}
                          </span>
                        </div>
                      </li>
                    )
                  })}
              </ol>
            ) : (
              <p>Nenhum atendimento vinculado foi retornado.</p>
            )
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
