# Design

## Context

Consulte `proposal.md` e as duas delta specs para a motivação e o comportamento
esperado. O frontend já possui `DataTableCard`, primitives semânticos de tabela
e duas implementações paralelas de filtro, tabela e paginação. A feature de
pacotes tem o conjunto mais completo de filtros e ações; a feature de pacientes
tem campos e contratos diferentes.

Na API irmã, `GET /api/service-packages` já devolve unidade, serviço, sessões,
frequência, preço e situação em página filtrável. O contrato atual de
`GET /patient/list` devolve `code`, `name`, `createdAt` e `unitIds`, mas a change
coordenada `completar-crud-e-filtro-de-pacientes` define `unitId`, `status`,
detalhe, edição e situação como contratos-alvo. O catálogo autorizado de
unidades já existe em `/api/units`.

## Goals / Non-Goals

**Goals:**

- Oferecer uma estrutura visual configurável para filtros, cabeçalhos, células,
  ações, estados e paginação, consumível por pacientes e pacotes.
- Fazer as duas telas usarem `Nome` como primeiro cabeçalho e manter os demais
  campos definidos por configuração de domínio.
- Migrar os pacotes sem alterar seus endpoints, permissões ou ações e migrar
  pacientes para consumir os contratos de unidade, situação e manutenção
  definidos pela API irmã.
- Ativar somente operações server-side reais, mantendo a validação de tenant,
  papel e unidade no backend.
- Cobrir a API visual comum, as configurações das duas features e os cenários de
  escopo, estados remotos, acessibilidade e responsividade.

**Non-Goals:**

- Criar uma biblioteca completa de DataTable com ordenação, seleção em massa,
  colunas configuráveis pelo usuário, exportação ou estado global.
- Transferir consultas HTTP, autorização, paginação ou regras de domínio para
  `src/components`.
- Implementar a migration ou os endpoints da API irmã nesta change.
- Inferir `EM_ATENDIMENTO`, serviço principal ou exclusão física para reproduzir
  a tabela de pacotes.
- Mudar o contrato de criação de paciente ou criar exclusão física.

## Decisions

### 1. Componente compartilhado orientado a configuração

Será criado um conjunto pequeno de componentes apresentacionais em
`src/components`, composto por uma tabela configurável e, se necessário, uma
barra de filtros/paginação que compartilhe a mesma configuração. A API tipada
deverá receber, no mínimo:

- identificador estável da linha;
- ordem, `label`, classes e renderizador de cada coluna;
- definição dos filtros visíveis, seus valores e opções;
- slots/callbacks para seleção, detalhe e ações por linha;
- estados de carregamento, atualização, erro, vazio e paginação;
- rótulos de acessibilidade e do total de registros.

O componente renderiza a estrutura, mas não conhece `Patient`, `ServicePackage`,
RTK Query, tenant, papel, endpoint ou mutation. A página continua orquestrando
estado, consulta e autorização; cada feature fornece renderizadores de células
e callbacks de domínio.

Uma tabela genérica baseada apenas em `children` foi rejeitada porque manteria
os cabeçalhos e estados duplicados. Uma tabela que recebe apenas nomes de
propriedades foi rejeitada porque não representaria células derivadas como
frequência, situação, unidades múltiplas ou ações.

### 2. Configuração dos campos e rótulos

O primeiro item da configuração de ambas as grades terá `label: "Nome"` e
renderizará o campo `name`. O rótulo não será inferido do nome da entidade:
`Pacote` deixa de ser cabeçalho, enquanto o título da página permanece
`Pacotes de serviços`.

A configuração de pacotes manterá os oito campos da experiência atual:
`Nome`, `Serviço`, `Unidade`, `Sessões`, `Frequência`, `Valor`, `Situação` e
`Ações`. A configuração de pacientes terá `Nome`, `Unidade`, `Situação` e
`Ações`, usando `ATIVO`/`INATIVO` fornecidos pela API. Código e data de cadastro
permanecem no detalhe, pois não fazem parte do conjunto de colunas solicitado
para a grade comum.

O bloco de ações será um slot da feature. Pacotes continuarão oferecendo
detalhe, edição e ativação/desativação; pacientes oferecerão
seleção/detalhe, edição e ativação/inativação pelos endpoints reais, sem
exclusão física.

### 3. Filtros declarados, não inferidos

O pacote será configurado com `name`, `unitId`, `serviceId`, `active` e
`totalSessions`. Paciente será configurado com `name`, `unitId` e `status`;
`serviceId` e `totalSessions` não serão renderizados. A UI enviará somente
`ATIVO` ou `INATIVO` e não criará `EM_ATENDIMENTO` localmente.

Aplicar ou limpar filtros deverá resetar a página para zero, limpar seleção
incompatível e preservar os critérios que a API realmente suporta. A barra
compartilhada não fará filtragem local silenciosa para esconder uma lacuna do
backend.

### 4. Unidade e situação de paciente com escopo server-side

O frontend consumirá a change irmã `completar-crud-e-filtro-de-pacientes`, que
adiciona `unitId` e `status` a `GET /patient/list`. Para `ADMIN`, o backend
validará que a unidade pertence à clínica autenticada; para `USER`/`BASIC`, a
consulta continuará limitada à unidade associada e um `unitId` divergente será
rejeitado ou não ampliará o resultado.

O frontend reutilizará o catálogo autorizado de `/api/units` para renderizar os
nomes correspondentes aos `unitIds` existentes na resposta. Se o catálogo não
resolver algum ID autorizado, a célula usará o marcador de ausência definido
para a listagem e não fará uma consulta global. A resposta de paciente não
precisa trocar IDs por objetos completos nesta change.

Adicionar parâmetros server-side é preferível a filtrar a página recebida no
navegador: preserva paginação real, evita vazamento de registros e mantém o
backend como autoridade. O frontend só habilitará os campos depois de a change
da API ser validada em ambiente integrado.

### 5. Manutenção de paciente depende de endpoints reais

O frontend mapeará o `status` retornado pela API para os rótulos `Ativo` e
`Inativo`. O detalhe poderá usar `GET /patient/{id}`; a edição usará
`PATCH /patient/{id}` com nome e unidades; a situação usará
`PATCH /patient/{id}/status` com `active`. Todas as respostas e erros serão
tratadas como operações remotas, sem estado local que aparente sucesso.

As mutações aparecerão somente para o papel autorizado pelo backend, conforme o
contrato da API irmã. Após sucesso, a lista e o detalhe serão invalidados ou
atualizados preservando filtros e página. A UI não terá exclusão física; a
inativação será a operação reversível de manutenção.

### 6. Estados, acessibilidade e compatibilidade

O componente comum manterá tabela semântica, cabeçalhos associados, nomes de
ações, estado selecionado, foco visível e `aria-busy`/anúncio de atualização.
Loading, erro e vazio serão estados distintos; o overflow horizontal ficará
restrito ao invólucro da tabela. A paginação receberá metadados normalizados e
um rótulo de entidade (`paciente(s)` ou `pacote(s)`) por configuração.

O adaptador de pacotes continuará aceitando o envelope paginado atual e o
fallback legado já documentado. O adaptador de pacientes continuará
normalizando a página e passará a enviar `unitId` apenas quando selecionado.
Nenhuma mudança será feita em endpoints de mutação de pacotes ou no fluxo de
cadastro de pacientes desta change.

## Risks / Trade-offs

- [A nova abstração pode virar um componente monolítico difícil de manter] →
  limitar o contrato a estrutura visual, manter renderizadores/ações nas
  features e rejeitar ordenação, exportação e estado global nesta change.
- [A change ativa de modernização de pacientes já altera filtros e tipos] →
  reconciliar seus artefatos e tarefas antes do apply; uma divergência de
  cadastro ou autorização deve permanecer naquela change.
- [O backend irmão pode ser publicado depois do frontend] → manter os
  controles de manutenção desabilitados até a change
  `completar-crud-e-filtro-de-pacientes` ser validada e verificar requests em
  ambiente integrado.
- [O catálogo de unidades pode não resolver todos os IDs da resposta] → usar
  marcador explícito, registrar o caso em teste e não buscar dados fora do
  escopo.
- [A API pode retornar uma situação sem a regra de atendimento futuro] → usar
  somente `ATIVO`/`INATIVO` e manter `EM_ATENDIMENTO` fora desta change.
- [A migração pode alterar nomes acessíveis usados por testes ou integrações]
  → atualizar testes para `Nome` como cabeçalho, preservando títulos de página,
  rótulos de ações e contratos HTTP.

## Migration Plan

1. Reconciliar esta change com `modernizar-listagem-e-vincular-pacientes` e
   confirmar que o contrato de cadastro não será duplicado.
2. Implementar e validar a change da API irmã
   `completar-crud-e-filtro-de-pacientes`.
3. Criar e testar a configuração/tabela compartilhada sem remover os
   componentes antigos.
4. Migrar pacotes primeiro, trocando apenas o cabeçalho `Pacote` por `Nome` e
   preservando filtros, ações, paginação, detalhe e mutations.
5. Atualizar tipos/adaptadores e migrar a página de pacientes para `Nome`,
   `Unidade`, `Situação` e ações reais.
6. Atualizar testes, READMEs e evidências de integração; executar lint, build,
   testes direcionados e `openspec validate --strict`.

Rollback: restaurar as configurações específicas e os componentes anteriores,
mantendo o parâmetro opcional de unidade sem alterar dados. Não executar
migration nem remover endpoints como parte do rollback.
