import { X } from 'lucide-react'

import type { ServiceOffering } from '@/@types/service'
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

interface ServiceDetailPanelProps {
  open: boolean
  item: ServiceOffering | null
  isLoading?: boolean
  isError?: boolean
  actionUpdating?: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (item: ServiceOffering, trigger: HTMLElement) => void
  onDelete: (item: ServiceOffering, trigger: HTMLElement) => void
}

export function ServiceDetailPanel({
  open,
  item,
  isLoading = false,
  isError = false,
  actionUpdating = false,
  onOpenChange,
  onEdit,
  onDelete,
}: ServiceDetailPanelProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto sm:max-w-xl"
      >
        <DialogHeader className="pr-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogDescription>Detalhe do serviço</DialogDescription>
              <DialogTitle className="mt-1">
                {item?.name ?? 'Serviço selecionado'}
              </DialogTitle>
            </div>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fechar detalhe do serviço"
              >
                <X aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="mt-2 space-y-3" role="status">
            <span className="sr-only">Carregando detalhe do serviço...</span>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : null}

        {isError ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            Não foi possível carregar o detalhe deste serviço.
          </p>
        ) : null}

        {!isLoading && !isError && item ? (
          <div className="space-y-5">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Nome</dt>
                <dd className="font-medium">{item.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Duração</dt>
                <dd className="font-medium">{item.durationMinutes} minutos</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Preço padrão</dt>
                <dd className="font-medium">R$ {item.price}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Capacidade</dt>
                <dd className="font-medium">{item.capacity} pessoa(s)</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={(event) => onEdit(item, event.currentTarget)}
              >
                Editar serviço
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={actionUpdating}
                onClick={(event) => onDelete(item, event.currentTarget)}
              >
                Excluir serviço
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
