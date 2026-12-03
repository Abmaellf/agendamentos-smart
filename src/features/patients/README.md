# Feature `patients`

## Objetivo

Concentrar a listagem paginada, filtros remotos, cadastro e manutenção
administrativa de pacientes. A rota pública da feature permanece `/paciente`.

## Estrutura

```text
patients/
├── api/
│   └── patients.ts
├── components/
│   ├── add-patient-modal.tsx
│   ├── edit-patient-modal.tsx
│   ├── patient-detail-modal.tsx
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

O cadastro existente continua em `POST /patient/save` e invalida a lista após
sucesso. O backend é a autoridade final para todas as operações.

## Verificação

Os testes de integração cobrem colunas, filtros de nome/unidade/situação,
paginação, vazio, erro recuperável, detalhe, foco, edição, situação e
restrição de mutações para BASIC. Os testes de API cobrem a normalização do
envelope e os contratos remotos de cadastro e manutenção.

## Importação CSV

Administradores têm acesso a `Importar CSV` na página de pacientes. A rota `/imports/patients` envia o arquivo para a API, mostra o resumo por linha e invalida o catálogo de pacientes após sucesso. O CSV de origem não é processado no navegador.
