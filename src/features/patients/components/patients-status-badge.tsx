import type { PatientStatus } from '@/@types/patient'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { CircleCheck, CirclePause } from 'lucide-react'

interface PatientStatusBadgeProps {
  status?: PatientStatus | null
  className?: string
}

export function PatientStatusBadge({ status, className }: PatientStatusBadgeProps) {
  switch (status) {
    case 'ATIVO':
      return (
        <Badge className={cn('border-emerald-200 bg-emerald-100 text-emerald-800', className)}>
          <CircleCheck aria-hidden="true" />
          Ativo
        </Badge>
      )
    case 'INATIVO':
      return (
        <Badge className={cn('border-slate-300 bg-slate-700 text-white', className)}>
          <CirclePause aria-hidden="true" />
          Inativo
        </Badge>
      )
    default:
      return <span className="text-muted-foreground">—</span>
  }
}
