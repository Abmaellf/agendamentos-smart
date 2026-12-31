# Feature `patients`

## Objetivo

Concentrar a listagem paginada, filtros remotos, cadastro e manutenção
administrativa de pacientes. A rota pública da feature permanece `/paciente`.

## Estrutura

```text
patients/
├── api/
│   ├── package-contracts.ts
│   └── patients.ts
├── components/
│   ├── add-patient-modal.tsx
│   ├── edit-patient-modal.tsx
│   ├── package-contract-appointments-modal.tsx
│   ├── patient-detail-modal.tsx
│   ├── patient-package-history.tsx
│   ├── patient-status-badge.tsx
│   ├── patient-table-filter.tsx
│   └── patient-table.tsx
├── model/
│   └── patient-errors.ts
├── pages/
│   └── patients-page.tsx
├── __tests__/
│   ├── patient-create.integration.test.tsx
│   └── patients-page.integration.test.tsx
└── README.md
```

## Contratos

| Operação | Endpoint |
| --- | --- |
| Listar e filtrar | `GET /patient/list?page&size&name&unitId&status` |
| Detalhar | `GET /patient/{id}` |
| Cadastrar | `POST /patient/save` |
| Editar | `PATCH /patient/{id}` com `name` e `unitIds` |
| Alterar situação | `PATCH /patient/{id}/status` com `active` |
| Listar pacotes contratados | `GET /api/package-contracts?patientId&page&size` |
| Atendimentos de um contrato | `GET /api/package-contracts/{id}` |

Não existe `DELETE` físico. A inativação é reversível, mantém o registro e
permite consultar `status=INATIVO`. A API continua responsável por tenant,
clínica, unidade e papel; o frontend apenas apresenta os controles autorizados.

## Listagem e filtros

`Patient` usa `ConfigurableDataTable` de `src/components` com as colunas
`Nome`, `Unidade`, `Situação` e `Ações`. Código e data de cadastro ficam no
detalhe; a grade não exibe serviço, frequência, sessões ou valor. O catálogo
de unidades autorizado resolve `unitIds` em nomes e usa `—` quando um ID não
pode ser resolvido sem ampliar o escopo.

Os filtros são `Nome`, `Unidade` e `Situação`. A situação aceita somente
`ATIVO` e `INATIVO`; `EM_ATENDIMENTO` não faz parte do contrato desta feature.
Aplicar ou limpar filtros retorna à primeira página, e a consulta envia
somente parâmetros suportados pela API.

Para `ADMIN`, a unidade pode ser selecionada entre as unidades autorizadas da
clínica. Para `BASIC`, o filtro é restrito à `activeUnitId` da sessão. Essa
restrição visual não substitui a validação server-side.

## Ações

- seleção da linha ou `Detalhes` abre `GET /patient/{id}`;
- `ADMIN` pode editar nome/unidades pelo `PATCH` correspondente;
- `ADMIN` pode ativar/inativar pelo `PATCH /status`;
- `BASIC` consulta o detalhe, mas não recebe controles de mutação;
- falhas remotas preservam filtros, página e dados anteriores, sem simular
  sucesso.

O modal de detalhe apresenta cabeçalho verde com nome do paciente, código,
situação, data de cadastro e unidades vinculadas em grupos de leitura. O
histórico de pacotes fica abaixo dos dados cadastrais e as ações no rodapé.
`ADMIN` vê edição e ativação/inativação conforme a situação atual; `BASIC`
dispõe somente da consulta e do fechamento. O cabeçalho mantém o fechamento
acessível durante carregamento ou erro, e campos indisponíveis usam marcador
textual sem dados fictícios.

O cadastro existente continua em `POST /patient/save` e invalida a lista após
sucesso. O backend é a autoridade final para todas as operações.

## Pacotes contratados

O detalhe e a edição mostram uma lista somente de leitura, paginada em grupos
de cinco contratos e independente da página da grade de pacientes. A API irmã
ordena por `createdAt DESC, id DESC` e devolve `content`, `page`, `size`,
`totalElements`, `totalPages` e `last`. Cada item apresenta a descrição
histórica da contratação, data, unidade e total de sessões. A descrição vem do
snapshot salvo no contrato; o nome da unidade é atual. Mudanças ou inativação
do pacote administrativo não alteram o snapshot exibido. O histórico trata
carregamento, vazio e erro com nova tentativa. `BASIC` o consulta apenas no
detalhe; a API valida clínica, paciente e unidade em todas as consultas.

Cada contratação aparece em um card com ícone, descrição que pode quebrar linha,
data, unidade, quantidade contratada e sua própria ação `Ver atendimentos`.
Os controles `Anterior` e `Próxima` continuam baseados nos metadados remotos.
No celular, conteúdo e ação se empilham para manter a leitura sem rolagem
horizontal da página.

`Ver atendimentos` abre um modal somente de leitura para o contrato selecionado.
`GET /api/package-contracts/{id}` devolve `{ contract, appointments }`; cada
atendimento contém `id`, `sequence`, `date`, `time` e `status` atual. A lista
exibe a sequência original, data, horário e status textual, inclusive
agendado, em atendimento, finalizado, cancelado e falta; o frontend também
reconhece `REAGENDADO` se a API passar a enviá-lo. O modal trata carregamento,
erro, nova tentativa, Escape e retorno do foco ao botão acionador. Fechá-lo
preserva a página do histórico e os campos em edição. Confirmação de novo
pacote e mutações de status de atendimento invalidam o cache do histórico.

O modal de atendimentos usa cabeçalho verde e identifica o snapshot da
contratação e a quantidade contratada. Cada atendimento retornado ocupa uma
linha com faixa e indicador próprios para `CANCELADO`, `AGENDADO`, `ATENDENDO`,
`FINALIZADO`, `FALTA` ou `REAGENDADO`, além do rótulo textual. A quantidade
contratada não é inferida do número de linhas. O modal permanece somente de
leitura e oferece fechamento identificado em português.

Os tipos e consultas do contrato ficam em `api/package-contracts.ts`. Os
endpoints dependem da change correspondente na API irmã. O endpoint antigo
`GET /api/package-appointments/{id}` mantém a resposta de confirmação e não
fornece o status atual dos atendimentos.

## Verificação

Os testes de integração cobrem colunas, filtros de nome/unidade/situação,
paginação, vazio, erro recuperável, detalhe, foco, edição, situação e
restrição de mutações para BASIC. Os testes de API cobrem a normalização do
envelope e os contratos remotos de cadastro e manutenção.
`patient-package-history.integration.test.tsx` cobre lista, paginação,
seleção, status, erros, nova tentativa, foco, edição e isolamento entre
pacientes.

## Importação CSV

Administradores têm acesso a `Importar CSV` na página de pacientes. A rota `/imports/patients` envia o arquivo para a API, mostra o resumo por linha e invalida o catálogo de pacientes após sucesso. O CSV de origem não é processado no navegador.
