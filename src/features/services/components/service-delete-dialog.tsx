import type { ServiceOffering } from '@/@types/service'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface ServiceDeleteDialogProps {
  open: boolean
  item: ServiceOffering | null
  isDeleting?: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function ServiceDeleteDialog({
  open,
  item,
  isDeleting = false,
  onOpenChange,
  onConfirm,
}: ServiceDeleteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Excluir serviço</DialogTitle>
          <DialogDescription>
            A exclusão não pode remover serviços que já estejam relacionados a
            profissionais, agendamentos ou pacotes.
          </DialogDescription>
        </DialogHeader>

        <p className="text-sm">
          Confirma a exclusão de <strong>{item?.name ?? 'este serviço'}</strong>?
        </p>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Cancelar
          </Button>
          <Button type="button" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? 'Excluindo...' : 'Excluir serviço'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
