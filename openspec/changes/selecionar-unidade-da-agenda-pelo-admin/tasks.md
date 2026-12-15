# Tasks

## 1. Contrato e contexto da unidade

- [ ] 1.1 Confirmar no ambiente integrado que `/api/units` lista as unidades da clínica do `ADMIN`, que `/api/appointments?unitId=...` consulta cada unidade autorizada e que a API rejeita `unitId` de outra clínica; registrar respostas ou bloqueio contratual sem dados sensíveis.
- [x] 1.2 Criar estado compartilhado da unidade exibida entre topbar e agenda, inicializado por `activeUnitId` após confirmação do catálogo e reiniciado ao mudar a sessão; verificar com testes de duas unidades, unidade inicial ausente e sessão `BASIC`.

## 2. Controle no topbar

- [x] 2.1 Implementar o botão e a lista de unidades na rota `/appointments` para `ADMIN`, entre calendário e ação de agendamento em tela ampla; verificar em teste do topbar ordem, nome acessível, opção selecionada e ausência em outras rotas e para `BASIC`.
- [x] 2.2 Tratar carregamento, falha e nova tentativa do catálogo e reorganização compacta; verificar por teste de teclado e viewport compacta que o controle permanece utilizável sem sobreposição ou rolagem horizontal.
- [x] 2.3 Atualizar `src/_layout/README.md` e a documentação de componentes compartilhados aplicável com o comportamento do controle; conferir a descrição contra os testes do topbar.

## 3. Agenda por unidade

- [x] 3.1 Usar a unidade exibida na consulta de agendamentos e nos cálculos de fuso/contexto da agenda, preservando a data; verificar em teste de integração os parâmetros por unidade e período, estado vazio, erro e nova tentativa.
- [x] 3.2 Ocultar dados e ações pendentes da unidade anterior durante a troca e impedir que respostas atrasadas contaminem a nova visualização; verificar em teste de integração com respostas fora de ordem, detalhes abertos e ação da hora corrente.
- [x] 3.3 Preservar o comportamento de `BASIC` e atualizar `src/features/appointments/README.md` com a unidade efetiva da visualização; verificar por teste que `BASIC` consulta apenas `activeUnitId` e que a documentação distingue seleção da agenda e unidade dos diálogos de criação.

## 4. Verificação integrada

- [x] 4.1 Executar os testes afetados, `npm run lint`, `npm run build` e `openspec validate selecionar-unidade-da-agenda-pelo-admin --strict`; registrar resultados e eventuais falhas preexistentes nas tarefas antes de considerar a change concluída.

## Evidências de execução (11/12/2026)

- 1.1: a inspeção do backend confirma `CatalogService.units` usando `UnitScopeService.allowedUnits` (todas as unidades da clínica para `ADMIN`) e `AppointmentService.findAll` validando `unitId` por clínica. A verificação HTTP integrada permanece pendente: `curl` na porta 8080 recusou conexão; `docker compose ps` mostrou apenas PostgreSQL ativo, sem contêiner da API. A pessoa responsável optou por manter a API parada. Nenhum dado foi alterado.
- 1.2 e 3.1–3.3: `agenda-unit-selection.integration.test.tsx` passou com 8 cenários de duas unidades, período preservado, vazio, erro/nova tentativa, resposta atrasada, detalhes, ação da hora, unidade inicial ausente, `BASIC` e troca de identidade.
- 2.1 e 2.2: os 5 testes direcionados de unidade em `app-topbar.test.tsx` passaram, incluindo ordem do botão, teclado, tenant, papel e estado de erro no topo compacto.
- 2.3 e 3.3: `src/_layout/README.md`, `src/components/README.md` e `src/features/appointments/README.md` descrevem seleção e limites do novo contexto.
- 4.1: `current-hour-action.integration.test.tsx` passou (7 testes); `appointment-details-dialog.integration.test.tsx` passou (6 testes); `npm run build` passou; ESLint dos arquivos alterados passou; `openspec validate selecionar-unidade-da-agenda-pelo-admin --strict` passou; `git diff --check` passou. `npm run lint` global falhou por 18 erros em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, arquivo não alterado nesta change. Dois testes antigos do topbar ainda esperam o botão manual `Novo agendamento`, comentado no código antes desta change.
