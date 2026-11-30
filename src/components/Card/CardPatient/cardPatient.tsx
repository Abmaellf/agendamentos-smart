import type { CardPatientProps, StatusPresentation } from '@/@types/appointment'
import type { AppointmentStatus } from '@/@types/appointment'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

const statusPresentation = {
  AGENDADO: {
    label: 'Aguardando atendimento',
    className: 'border-white bg-appointment-yellow text-black',
  },
  FALTA: {
    label: 'Falta',
    className: 'border-white bg-appointment-red text-white',
  },
  REAGENDADO: {
    label: 'Cancelado',
    className: 'border-white bg-[#121214] text-white',
  },
  CANCELADO: {
    label: 'Cancelado',
    className: 'border-white bg-[#121214] text-white',
  },
  ATENDENDO: {
    label: 'Em atendimento',
    className: 'border-white bg-appointment-blue text-white',
  },
  FINALIZADO: {
    label: 'Atendida',
    className: 'border-white bg-appointment-green text-white',
  },
} satisfies Record<AppointmentStatus, StatusPresentation>

export function CardPatient({ appointment, isToday }: CardPatientProps) {
  const presentation = statusPresentation[appointment.status]
  return (
    <Card
      role="article"
      aria-label={`Agendamento de ${appointment.patient.name}: ${presentation.label}`}
      data-status={appointment.status}
      data-today={isToday}
      className={cn(
        'flex flex-row items-center justify-start gap-8 rounded-none border px-[18px] py-0 shadow-none',
        presentation.className,
      )}
    >
      <span>{appointment.startsAt}</span>
      <Separator orientation="vertical" className="h-[100px] bg-white" />
      <div className="flex w-full flex-col items-center justify-end">
        <h2>{appointment.patient.name}</h2>
        {/* <h3>{appointment.patient.pathology.join(', ')}</h3> */}
        <h3>{appointment.status}</h3>
      </div>
    </Card>
  )
}
