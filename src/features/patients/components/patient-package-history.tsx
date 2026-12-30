import type {
  PackageContractPage,
  PackageContractSummary,
} from '../api/package-contracts'
import { Button } from '@/components/ui/button'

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
    <section className="space-y-3 border-t pt-4" aria-label="Pacotes contratados">
      <h3 className="text-base font-semibold">Pacotes contratados</h3>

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
          <ul className="space-y-2">
            {data.content.map((contract) => (
              <li key={contract.id} className="rounded-md border p-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-medium">
                      {contract.description || 'Descrição indisponível'}
                    </p>
                    <p className="text-muted-foreground">
                      Contratado em {dateLabel(contract.createdAt)} ·{' '}
                      {contract.unitName || 'Unidade indisponível'}
                    </p>
                    <p>{contract.totalSessions} atendimento(s) contratado(s)</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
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
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>
              {data.totalElements} pacote(s) contratado(s) · Página{' '}
              {data.page + 1} de {data.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.page <= 0}
                onClick={() => onPageChange(data.page - 1)}
                aria-label="Página anterior dos pacotes"
              >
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
