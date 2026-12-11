# Proposal

## Why

A listagem ZENFISIO fornecida é um CSV de pacientes, enquanto o fluxo XLSX existente importa pacientes com agendamentos. É necessário aceitar também essa lista no fluxo separado de pacientes, sem perder os códigos de origem ou confundir pessoas de mesmo nome.

## What Changes

- Adicionar importação administrativa de pacientes por CSV UTF-8 com BOM opcional, delimitador `;` e cabeçalhos `Código`, `Nome` e `Data de cadastro`, aceitando o layout de 31 colunas do anexo.
- Associar cada código de origem ao paciente na clínica autenticada, com repetição idempotente e erros por linha.
- Acrescentar uma tela de upload com seleção de unidade e resumo, acessível a partir da gestão de pacientes.
- Não importar agendamentos nem persistir as 28 colunas adicionais do anexo; não executar a importação dos dados reais nesta entrega.

## Capabilities

### New Capabilities

- `patient-csv-import`: contrato de upload, mapeamento, autorização, idempotência e resultado da listagem de pacientes.

### Modified Capabilities

- Nenhuma.

## Impact

Novo `POST /api/imports/patients` multipart na API irmã, parser CSV sem dependência nova, uso da referência de origem já persistida, tela e adaptador RTK Query no frontend. Não há migration planejada. O arquivo fornecido tem 138 linhas, 138 códigos únicos e 121 nomes distintos; apenas três das 31 colunas têm valores.
