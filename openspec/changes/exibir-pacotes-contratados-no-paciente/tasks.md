# Tasks

## 1. Contratos da API irmã

- [x] 1.1 Concluir a leitura autorizada de `GET /api/package-contracts/{id}` prevista em `agendamento-automatico-por-pacotes`, com snapshot e todos os atendimentos vinculados (`id`, sequência, data/hora e status atual); verificar teste de integração com contrato próprio, outro paciente e outra clínica/unidade.
- [x] 1.2 Implementar `GET /api/package-contracts?patientId=&page=&size=` com paginação real, metadados e ordem `createdAt DESC, id DESC`; verificar teste de integração com mais de uma página, empate de data, pacote administrativo alterado/inativo, paciente sem contratos e escopo `ADMIN`/`BASIC`.
- [x] 1.3 Documentar na API irmã os campos, status, paginação e respostas de erro dos dois endpoints; verificar revisão do contrato contra as respostas dos testes de integração e a ausência de dados de outra clínica/unidade.

## 2. Consultas frontend do histórico

- [x] 2.1 Adicionar tipos e consultas de lista por `patientId`/página e detalhe por `contractId`, preservando os metadados da API e o snapshot; verificar testes de contrato com resposta paginada, histórico vazio, status variados e erro remoto.
- [x] 2.2 Isolar cache e seleção por paciente/contratação e atualizar a consulta após confirmação de novo pacote ou mudança de status dos atendimentos; verificar teste que troca de paciente sem mostrar dados anteriores e recarrega status após a mutação existente.
- [x] 2.3 Registrar os novos endpoints, campos e dependência da API irmã no README de `patients`; verificar que a documentação corresponde aos testes do adaptador.

## 3. Lista nos modais do paciente

- [x] 3.1 Apresentar a lista somente de leitura no detalhe e na edição, com data de contratação, identificação do snapshot, unidade, total e controles de página independentes da grade principal; verificar teste de interface para os dois contextos, ordem recebida da API, mudança de página e preservação dos campos editados.
- [x] 3.2 Tratar carregamento, vazio, falha e nova tentativa na lista, sem dados fictícios ou reaproveitamento visual de outro paciente; verificar testes de interface para cada estado e para acesso `BASIC` apenas no detalhe.
- [x] 3.3 Atualizar no README de `patients` o fluxo da lista e sua paginação; verificar revisão com o comportamento dos testes de interface.

## 4. Modal dos atendimentos e integração

- [x] 4.1 Abrir um modal somente de leitura por contratação com sequência, data, horário e rótulo textual do status atual de cada atendimento; verificar testes com atendimentos reagendado, finalizado, cancelado e falta, preservando snapshot e quantidade contratada.
- [x] 4.2 Tratar carregamento, erro, nova tentativa, fechamento por Escape e retorno de foco ao item acionador em detalhe e edição; verificar testes de teclado, troca de contratação e viewport estreita sem perda da página ou dos campos editados.
- [x] 4.3 Documentar no README de `patients` o modal de atendimentos e os limites de leitura; verificar revisão contra o fluxo implementado.
- [x] 4.4 Executar testes afetados, `npm run lint`, `npm run build` e `openspec validate exibir-pacotes-contratados-no-paciente --strict`; registrar resultados, falhas preexistentes ou dependências externas antes de marcar a tarefa concluída.

## 5. Documentação técnica da implementação

- [x] 5.1 Documentar em `docs/` o passo a passo da implementação frontend e backend, com códigos novos, comparativos antes/agora dos arquivos alterados, caminhos e linhas atuais, contratos, testes e limitações; incluir o documento no índice de documentação e validar as referências.

## Verificação (30/12/2026)

- Frontend: 8/8 testes do histórico e 21/21 testes do diálogo de contratação passaram isoladamente. O conjunto de pacientes e pacotes chegou a 42/43; a falha restante foi timeout de 5 s em um teste existente do diálogo de contratação, que passou isoladamente.
- `npx eslint` nos arquivos alterados passou. `npm run build` passou. `openspec validate exibir-pacotes-contratados-no-paciente --strict` passou.
- `npm run lint` global encontrou 18 erros em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, arquivo não alterado nesta change.
- A suíte frontend completa registrou 307 testes aprovados e 10 falhas em 3 arquivos. Duas falhas de `app-topbar.test.tsx`, reproduzidas isoladamente, esperam o botão “Novo agendamento”; os demais resultados da suíte completa exigem investigação fora desta change.
- API irmã: testes focados de serviço e HTTP passaram, inclusive com dois pacientes da mesma clínica; `./mvnw test` executou 127 testes, com 2 falhas em `ServicePackageControllerIntegrationTest` por expectativa de nome administrativo divergente. A validação OpenSpec estrita da API irmã passou.
- Guia de implementação criado em `docs/IMPLEMENTACAO-CHANGE-EXIBIR-PACOTES-CONTRATADOS-NO-PACIENTE.md` e ligado em `docs/README.md`; links de arquivo/linha e blocos de código verificados em 30/12/2026.
