# Tasks

## 1. Contrato visual e ação de início

- [x] 1.1 Confirmar os tipos e o adaptador de status existentes, mantendo
  `ATENDENDO` como comando e `FINALIZADO` como retorno; verificar que nenhum
  endpoint ou payload novo é necessário.
  - Evidência: `src/@types/appointment.ts` e `src/features/appointments/api/appointments.ts`
    já usam o comando `ATENDENDO` e a resposta da API; nenhum contrato novo foi
    adicionado.
- [x] 1.2 Renomear o botão e seus nomes acessíveis para `Iniciar atendimento`
  e mapear `ATENDENDO` para `Em atendimento` no modal; cobrir sucesso, erro e
  bloqueio após a transição no teste de integração.
  - Evidência: `appointment-details-dialog.tsx` e sua suíte de integração usam
    o novo rótulo, preservam o PATCH com `ATENDENDO` e verificam `Em atendimento`.

## 2. Cartões e legenda

- [x] 2.1 Criar o token visual distinto de andamento e aplicá-lo ao cartão
  `ATENDENDO`, preservando `Atendida` para `FINALIZADO` e os demais estados.
- [x] 2.2 Adicionar `Em atendimento` à legenda com descrição acessível e
  verificar os cinco grupos no teste da agenda, sem alterar `data-status`.
  - Evidência: token `appointment-blue`, mapa de status, `CardPatient`, legenda
    de cinco grupos e asserts de `data-status`/classes atualizados.

## 3. Documentação e verificação

- [x] 3.1 Atualizar `src/features/appointments/README.md` com o vocabulário,
  o comando técnico e a responsabilidade do backend pela conclusão após 55
  minutos.
  - Evidência: README documenta `ATENDENDO` como `Em atendimento`, o comando
    `Iniciar atendimento` e a conclusão backend em 55 minutos.
- [x] 3.2 Executar testes direcionados do modal/agenda, `npm run lint`,
  `npm run build` e `openspec validate
  iniciar-atendimento-e-finalizacao-automatica --strict`; registrar qualquer
  bloqueio real sem marcar a tarefa como concluída.
  - Evidência: testes direcionados e suíte completa passaram (33 arquivos/215
    testes com `--maxWorkers=1`), `npm run lint`, `npm run build` e validação
    estrita passaram. O build mantém apenas o alerta existente de chunk grande.
