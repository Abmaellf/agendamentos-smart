import type { AppointmentStatus } from '@/@types/appointment'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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

const statusLabels: Record<AppointmentStatus, string> = {
  AGENDADO: 'Aguardando atendimento',
  ATENDENDO: 'Em atendimento',
  FINALIZADO: 'Atendida',
  CANCELADO: 'Cancelado',
  FALTA: 'Falta',
  REAGENDADO: 'Reagendado',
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Atendimentos do pacote</DialogTitle>
          <DialogDescription>
            {contract?.description || 'Descrição da contratação indisponível'}
          </DialogDescription>
        </DialogHeader>

        {isError ? (
          <div className="space-y-2" role="alert">
            <p>Não foi possível carregar os atendimentos deste pacote.</p>
            <Button type="button" variant="outline" onClick={onRetry}>
              Tentar novamente
            </Button>
          </div>
        ) : isFetching && !data ? (
          <p role="status">Carregando atendimentos...</p>
        ) : data ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {data.contract.totalSessions} atendimento(s) contratado(s)
            </p>
            {data.appointments.length ? (
              <ol className="space-y-2">
                {[...data.appointments]
                  .sort((a, b) => a.sequence - b.sequence)
                  .map((appointment) => (
                    <li key={appointment.id} className="rounded-md border p-3 text-sm">
                      <p className="font-medium">
                        Atendimento {appointment.sequence} ·{' '}
                        {dateLabel(appointment.date)} às{' '}
                        {appointment.time.slice(0, 5)}
                      </p>
                      <p>Status: {statusLabels[appointment.status] ?? 'Indisponível'}</p>
                    </li>
                  ))}
              </ol>
            ) : (
              <p>Nenhum atendimento vinculado foi retornado.</p>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
