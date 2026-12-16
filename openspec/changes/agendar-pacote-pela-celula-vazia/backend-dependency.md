# Dependência de validação na API

Em 15/12/2026, a inspeção somente leitura da API irmã
`api-agendamento-smart-api` encontrou estes pontos:

- `PackageAppointmentService.preview` calcula as sessões e retorna a prévia sem
  comparar `startsAt` com o relógio. A prévia de uma sessão passada pode ser
  aceita, contrariando o cenário de rejeição definitiva desta delta spec.
- `PackageAppointmentService.confirm` chama a prévia e então
  `AppointmentService.create`; este último rejeita `startsAt` que não seja
  posterior ao relógio com `APPOINTMENT_IN_THE_PAST`. A transação sugere
  rollback da contratação, mas a ausência de persistência parcial ainda
  precisa de teste integrado.
- A tentativa de acesso a `localhost:8080` falhou por conexão recusada. Não foi
  possível verificar prévia, confirmação e rollback no ambiente integrado.

Antes de liberar a entrada pela célula, criar uma change na API irmã para
rejeitar, na prévia e na confirmação, qualquer sessão passada no fuso da
unidade; cobrir a operação com teste integrado que prove ausência de contrato
e agendamentos após rejeição. Reexecutar a verificação integrada da tarefa
1.3 desta change quando a API estiver disponível. O frontend implementa a
validação antecipada da data e hora informadas, mas ela não substitui essa
garantia da API.
