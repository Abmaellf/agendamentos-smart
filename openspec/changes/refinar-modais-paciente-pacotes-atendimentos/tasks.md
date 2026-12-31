# Tasks

## 1. Detalhe do paciente

- [x] 1.1 Reorganizar o modal de detalhe com cabeçalho verde, identificação do paciente, dados cadastrais e rodapé de ações responsivo; verificar visualmente em 1280 px e 375 px com paciente ativo, inativo e nome longo.
- [x] 1.2 Ajustar estados de carregamento, falha e ausência de dados dentro do novo layout, preservando fechamento e permissões `ADMIN`/`BASIC`; verificar os fluxos em `patients-page.integration.test.tsx`, incluindo ações disponíveis, Escape e retorno de foco.
- [x] 1.3 Atualizar a seção de detalhe no README de `patients` com a hierarquia e as ações; verificar que os rótulos e limites de permissão documentados correspondem à interface e aos testes.

## 2. Cards de pacotes contratados

- [x] 2.1 Refinar `PatientPackageHistory` com cards individuais, descrição histórica, metadados e ação por contratação, mantendo a paginação remota; verificar em `patient-package-history.integration.test.tsx` a associação entre card e modal, os metadados de página e o uso no detalhe e na edição.
- [x] 2.2 Reorganizar cards, botão e paginação em largura estreita e com descrição extensa, sem sobreposição ou rolagem horizontal da página; verificar visualmente em 1280 px e 375 px, inclusive na edição com rascunho preenchido.
- [x] 2.3 Atualizar a seção de pacotes contratados no README de `patients` para descrever os cards e a paginação preservada; verificar o texto contra os testes e a resposta atual da API.

## 3. Modal de atendimentos do pacote

- [x] 3.1 Refinar o modal de atendimentos com cabeçalho verde, identificação da contratação, quantidade contratada e linhas de sequência/data/horário/status; verificar em `patient-package-history.integration.test.tsx` os seis estados conhecidos, a ordem e a distinção entre quantidade contratada e linhas retornadas.
- [x] 3.2 Manter carregamento, vazio, erro, nova tentativa, fechamento visível em português e foco no acionador ao fechar por botão ou Escape; verificar testes de interação no detalhe e na edição, inclusive troca de pacote sem mostrar dados anteriores.
- [x] 3.3 Verificar visualmente o modal em 1280 px e 375 px com lista extensa e texto longo, confirmando leitura dos status sem depender da cor e acesso ao fechamento; registrar o resultado da revisão junto à implementação.
- [x] 3.4 Atualizar no README de `patients` a apresentação dos atendimentos e seus status, preservando o caráter somente de leitura; verificar a documentação contra os cenários cobertos pelos testes.

## 4. Verificação integrada

- [x] 4.1 Executar os testes afetados da feature `patients`, `npm run build`, `npm run lint` e `openspec validate refinar-modais-paciente-pacotes-atendimentos --strict`; registrar resultados, falhas preexistentes e dependências externas sem marcar sucesso não comprovado.
- [x] 4.2 Revisar o diff final para confirmar que não houve alteração de contratos HTTP, rota, paginação, dados, permissões ou componentes globais fora do escopo; verificar com `git diff --check` e inspeção dos arquivos alterados.

## 5. Documentação técnica da implementação

- [x] 5.1 Criar em `docs/` um guia detalhado e exclusivo do frontend para esta change, com passo a passo, caminhos e linhas atuais, trechos de código anteriores e atuais, explicações, testes e limites observados; incluí-lo no índice `docs/README.md` e verificar links, linhas e coerência com o diff e as verificações registradas.

## Verificação (30/12/2026)

- `npm run test -- src/features/patients --reporter=dot --silent`: 27 testes aprovados em 4 arquivos. Inclui fechamento por botão/Escape, retorno de foco, papéis, paginação, os seis status e quantidade contratada diferente da lista retornada.
- `npm run build`: aprovado. `npx eslint` nos componentes e testes alterados: aprovado. `openspec validate refinar-modais-paciente-pacotes-atendimentos --strict` e `git diff --check`: aprovados.
- `npm run lint` global: 18 erros preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, arquivo não alterado nesta change.
- Revisão visual com os componentes reais em prévia estática: capturas em 1280 px e 375 px para detalhe ativo/inativo, descrição longa, histórico na edição e modal com seis atendimentos. Conteúdo e ações permaneceram legíveis e alcançáveis por rolagem; a prévia temporária foi removida. Esta revisão não substitui uma inspeção integrada com a API em execução.
- Na aplicação inicial, `git diff --name-only` mostrou apenas componentes, testes e README da feature `patients`; nenhum contrato HTTP, rota, dependência ou componente global foi alterado. A tarefa 5.1 acrescenta apenas documentação transversal e planejamento OpenSpec.
- Guia frontend criado em `docs/IMPLEMENTACAO-CHANGE-REFINAR-MODAIS-PACIENTE-PACOTES-ATENDIMENTOS-FRONTEND.md` e ligado em `docs/README.md`; 51 links e seus números de linha verificados, blocos de código e espaços finais checados. Após alinhar `REAGENDADO` à paleta neutra do design, 9/9 testes direcionados, build, lint do componente e validação OpenSpec estrita passaram; a suíte da feature completa não foi repetida depois desse ajuste visual.
