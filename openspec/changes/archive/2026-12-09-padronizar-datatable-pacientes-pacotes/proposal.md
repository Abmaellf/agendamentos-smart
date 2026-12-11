# Proposal

## Why

As listagens de pacientes e pacotes representam catálogos administrativos
semelhantes, mas hoje repetem filtros, tabela, paginação e estados em
componentes diferentes. Isso gera rótulos inconsistentes — especialmente
`Pacote` versus `Paciente` — e torna difícil manter a mesma experiência sem
misturar regras de domínio.

A padronização é viável na camada visual, mas os dois bloqueios de contrato
foram separados em uma change própria da API irmã:
`completar-crud-e-filtro-de-pacientes`. A change do frontend passa a depender
dela para habilitar situação, edição, inativação e filtro server-side por
unidade, sem simular operações enquanto a API não estiver disponível.

## What Changes

- Criar uma capacidade de listagem tabular configurável, compartilhada entre as
  features de pacientes e pacotes, sem importar tipos, APIs, permissões ou
  regras de uma feature específica.
- Padronizar o primeiro cabeçalho visível como `Nome` nas duas telas; o título
  da página e o nome da entidade continuam sendo `Pacientes` e `Pacotes de
  serviços`.
- Configurar a listagem de pacotes com filtros `Nome`, `Unidade`, `Serviço`,
  `Situação` e `Sessões`, e colunas `Nome`, `Serviço`, `Unidade`, `Sessões`,
  `Frequência`, `Valor`, `Situação` e `Ações`, preservando seus fluxos de
  detalhe, edição e ativação/desativação.
- Configurar a listagem de pacientes sem filtros de `Serviço` e `Sessões`, e
  sem as colunas `Serviço`, `Frequência`, `Sessões` e `Valor`. A configuração
  alvo prioriza `Nome`, `Unidade`, `Situação` quando houver contrato de status,
  e `Ações`; código e data de cadastro permanecem disponíveis no detalhe quando
  fornecidos pela API.
- Ajustar o filtro de unidade de pacientes no contrato de listagem, mantendo a
  API como autoridade de clínica/unidade. O frontend poderá usar o catálogo de
  unidades autorizado para apresentar os nomes correspondentes aos `unitIds`.
- Consumir, após a change da API irmã, `status=ATIVO|INATIVO`, o detalhe do
  paciente, a edição administrativa e a ativação/inativação; não oferecer
  exclusão física.
- Não ativar filtros ou ações de pacientes antes de a API irmã disponibilizar e
  validar os contratos correspondentes.
- Preservar paginação server-side, estados de carregamento/erro/vazio, foco,
  responsividade, seleção e ações específicas de cada feature.

Fora de escopo: implementação da migration e dos endpoints da API irmã,
exclusão física, prontuário, alteração de permissões/isolamento de tenant,
status `EM_ATENDIMENTO`, mudança dos contratos de criação de paciente e mudança
dos contratos de mutação de pacotes.

## Capabilities

### New Capabilities

- `catalog-listing-standardization`: comportamento consistente e configurável
  para filtros, tabela, paginação, rótulos, ações e estados das listagens de
  pacientes e pacotes.

### Modified Capabilities

- `legacy-patient-management`: ajustar filtros e apresentação da listagem de
  pacientes ao padrão comum, sem declarar como entregues operações que o
  backend ainda não oferece.

## Impact

- Frontend: `src/components`, `src/features/patients`,
  `src/features/packages`, tipos/adaptadores, testes de integração e READMEs
  das features.
- API irmã: change `completar-crud-e-filtro-de-pacientes`, responsável por
  migration de situação, filtro de unidade/situação, detalhe, edição e
  ativação/inativação server-side. Não há alteração necessária no contrato de
  pacotes.
- Contratos HTTP consumidos: `GET /patient/list` com `unitId` e `status`,
  `GET /patient/{id}`, `PATCH /patient/{id}` e
  `PATCH /patient/{id}/status`; `GET /api/service-packages` permanece
  compatível.
- Dependências: a change ativa de modernização/cadastro de pacientes deve ser
  reconciliada antes da implementação para evitar duplicar tarefas de contrato.
  A lacuna de status de paciente deve ser tratada como dependência explícita,
  não como valor fabricado no frontend.
