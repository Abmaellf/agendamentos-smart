# Tasks

## 1. Reconciliacao de contratos e escopo

- [x] 1.1 Reconciliar esta change com `modernizar-listagem-e-vincular-pacientes` e `refatorar-listagem-pacientes-mestre-detalhe`, registrando quais tarefas de cadastro, filtros e tabela permanecem nesta entrega e verificando a coerencia com `openspec status`.
- [x] 1.2 Consumir a change irmã `completar-crud-e-filtro-de-pacientes`, que deve entregar `GET /patient/list` com `unitId` e `status`, mantendo a validação de tenant e papel no backend; não duplicar a implementação da API nesta change.
- [x] 1.3 Confirmar no contrato compartilhado que `unitIds`, `code`, `createdAt` e `status` (`ATIVO`/`INATIVO`) estão disponíveis para pacientes, que `/api/units` é suficiente para exibir nomes e que os endpoints de detalhe, edição e situação estão publicados antes de habilitar as ações; atualizar DTOs, mocks e documentação conforme o contrato real.

## 2. Componente tabular compartilhado

- [x] 2.1 Criar a API tipada do componente visual compartilhado para receber chave de linha, colunas com `label` e renderização, filtros declarados, ações, seleção, paginação e rótulos de acessibilidade, sem importar tipos ou APIs de pacientes/pacotes; verificar testes de contrato de propriedades e compilação TypeScript.
- [x] 2.2 Implementar estados de carregamento, atualização, erro, vazio, seleção, foco, overflow local e paginação com total/rótulo configurável; verificar testes RTL para cabeçalhos semânticos, `aria-busy`, anúncios, controles desabilitados e viewport estreita.
- [x] 2.3 Atualizar `src/components/README.md` para documentar a responsabilidade, a API e os limites do componente compartilhado; verificar que a documentação não atribui autorização, consulta HTTP ou regra de domínio à camada comum.

## 3. Migração da listagem de pacotes

- [x] 3.1 Migrar `PackagesPage` e seus filtros para a configuração comum com `Nome`, `Unidade`, `Serviço`, `Situação` e `Sessões`, mantendo os mesmos parâmetros, paginação e fallback de resposta; verificar a integração de filtros, limpeza e retorno à primeira página.
- [x] 3.2 Migrar a grade de pacotes para `Nome`, `Serviço`, `Unidade`, `Sessões`, `Frequência`, `Valor`, `Situação` e `Ações`, renomeando somente o cabeçalho `Pacote` para `Nome`; verificar detalhe, edição, ativação/desativação, seleção, foco e mensagens existentes.
- [x] 3.3 Atualizar `src/features/packages/README.md` e os testes da feature para registrar o componente comum, o conjunto de campos e os contratos preservados; verificar `npm run test -- src/features/packages` e a ausência de regressão no acesso BASIC.

## 4. Migração da listagem de pacientes

- [x] 4.1 Atualizar tipos, adaptador e página para enviar `unitId` e `status` somente quando selecionados e carregar o catálogo de unidades autorizado para resolver `unitIds` em nomes; verificar requests de ADMIN, escopo imutável de USER/BASIC, paginação, limpeza e estado de catálogo indisponível.
- [x] 4.2 Migrar a grade de pacientes para `Nome`, `Unidade`, `Situação` e `Ações`, sem `Serviço`, `Frequência`, `Sessões` ou `Valor`; manter código/data no detalhe e usar somente `ATIVO`/`INATIVO` do backend; verificar linhas, vazio, erro, filtro de situação, seleção por teclado e ausência de `EM_ATENDIMENTO` local.
- [x] 4.3 Integrar detalhe, edição e situação aos contratos reais `GET /patient/{id}`, `PATCH /patient/{id}` e `PATCH /patient/{id}/status`; restringir os controles conforme autorização do backend, tratar erros sem sucesso aparente e invalidar lista/detalhe preservando filtros e página após sucesso.
- [x] 4.4 Preservar o cadastro em `POST /patient/save`, a invalidação da lista e os fluxos existentes durante a migração, sem reintroduzir `POST patients` ou criar `DELETE`; verificar os testes de criação e de integração da rota `/paciente` em conjunto com a change ativa de cadastro.
- [x] 4.5 Atualizar `src/features/patients/README.md` e os builders/handlers de teste para refletir filtros, colunas e operações reais; verificar que a documentação descreve edição/inativação somente após a API irmã e não promete exclusão física ou serviço principal.

## 5. Verificação integrada

- [x] 5.1 Executar os testes direcionados de componentes, pacientes e pacotes, os testes de contrato/adaptadores e a integração frontend/backend com filtro de unidade; registrar comandos, resultados e qualquer bloqueio externo real.
- [x] 5.2 Executar `npm run lint` e `npm run build`, corrigindo falhas introduzidas pela migração e separando falhas preexistentes dos problemas desta change; registrar a saída observada.
- [x] 5.3 Executar `openspec validate padronizar-datatable-pacientes-pacotes --strict` e revisar que cada requisito possui cenário verificável, que as tarefas refletem o estado real e que a change está pronta para aplicação.

## Workflow follow-up

- Aplicar esta change somente após a revisão dos artefatos e a confirmação da change irmã `completar-crud-e-filtro-de-pacientes` no backend para filtros, detalhe, edição e situação.
- Arquivar somente depois de concluir as tarefas, validar estritamente e atualizar as specs principais; registrar o status da API irmã e os contratos efetivamente publicados.
