import type {
  PackageContractPage,
  PackageContractSummary,
} from '../api/package-contracts'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Package } from 'lucide-react'

interface PatientPackageHistoryProps {
  data?: PackageContractPage
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onPageChange: (page: number) => void
  onOpenContract: (contract: PackageContractSummary, trigger: HTMLElement) => void
}

function dateLabel(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Data indisponível'
    : new Intl.DateTimeFormat('pt-BR').format(date)
}

export function PatientPackageHistory({
  data,
  isLoading,
  isFetching,
  isError,
  onRetry,
  onPageChange,
  onOpenContract,
}: PatientPackageHistoryProps) {
  return (
    <section className="min-w-0 space-y-5 border-t border-emerald-200 pt-6" aria-label="Pacotes contratados">
      <h3 className="text-2xl font-bold text-emerald-950">Pacotes contratados</h3>

      {isError ? (
        <div className="space-y-2" role="alert">
          <p>Não foi possível carregar os pacotes contratados.</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Tentar novamente
          </Button>
        </div>
      ) : isLoading || (isFetching && !data) ? (
        <p role="status">Carregando pacotes contratados...</p>
      ) : data?.content.length ? (
        <>
          <ul className="space-y-4">
            {data.content.map((contract) => (
              <li key={contract.id} className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
                <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-900" aria-hidden="true">
                    <Package className="size-7" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="break-words text-lg leading-snug font-bold text-slate-950">
                      {contract.description || 'Descrição indisponível'}
                    </p>
                    <p className="break-words text-sm text-slate-600">
                      Contratado em {dateLabel(contract.createdAt)} ·{' '}
                      {contract.unitName || 'Unidade indisponível'}
                    </p>
                    <p className="font-semibold text-slate-900">{contract.totalSessions} atendimento(s) contratado(s)</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 shrink-0 border-emerald-700 px-4 text-emerald-950 hover:bg-emerald-100 hover:text-emerald-950 sm:self-start"
                    onClick={(event) =>
                      onOpenContract(contract, event.currentTarget)
                    }
                    aria-label={`Ver atendimentos do pacote ${contract.description || contract.id}`}
                  >
                    Ver atendimentos
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
            <p>
              {data.totalElements} pacote(s) contratado(s) · Página{' '}
              {data.page + 1} de {data.totalPages}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.page <= 0}
                onClick={() => onPageChange(data.page - 1)}
                aria-label="Página anterior dos pacotes"
              >
                <ChevronLeft aria-hidden="true" />
                Anterior
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.last}
                onClick={() => onPageChange(data.page + 1)}
                aria-label="Próxima página dos pacotes"
              >
                Próxima
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <p>Nenhum pacote contratado para este paciente.</p>
      )}
    </section>
  )
}
