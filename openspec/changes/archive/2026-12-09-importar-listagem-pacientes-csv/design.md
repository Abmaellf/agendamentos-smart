# Design

## Context

A API já possui `PATIENT_IMPORT_REFERENCE` e importação XLSX de agendamentos. O CSV anexo tem códigos únicos, nomes repetidos e 28 colunas inteiramente vazias.

| Coluna do CSV | Tratamento na importação de pacientes |
| --- | --- |
| `Código` | Referência externa `ZENFISIO` na clínica, sem substituir o código interno. |
| `Nome` | Nome do paciente, normalizado antes da gravação. |
| `Data de cadastro` | Validação de `dd/MM/yyyy HH:mm:ss`; não altera `created_at`. |
| Demais 28 colunas | Aceitas no arquivo, mas não exigidas nem persistidas, mesmo se tiverem valores. |

## Goals / Non-Goals

**Goals:** Reusar a chave de referência existente, processar linhas independentemente e oferecer feedback administrativo.

**Non-Goals:** Carregar os dados reais automaticamente, preservar a data de cadastro como auditoria interna ou importar campos vazios.

## Decisions

- Endpoint próprio `/api/imports/patients`, mantendo inalterado o XLSX de agenda. O parser CSV usa biblioteca padrão Java, com tratamento de aspas e `;`; não há nova dependência.
- Origem fixada no servidor em `ZENFISIO`; o navegador não controla tenant nem fonte. `unitId` é validado antes das linhas.
- Cada linha usa transação própria e referência única existente. A trava da clínica serializa a resolução de códigos e impede duplicação por requisições concorrentes.
- A tela aproveita a sessão e o catálogo de unidades existentes, com mutação RTK Query separada e invalidação da lista de pacientes.

## Risks / Trade-offs

- [CSV com quebras de linha dentro de campos] → parser deve respeitar aspas antes de separar registros.
- [Dois códigos para o mesmo nome] → preservar dois pacientes porque o código é a identidade da fonte.
- [Data externa diferente de criação interna] → validar o campo e não sobrescrever `created_at` auditável.

## Verificação do anexo atual

Em 09/12/2026, a inspeção estrutural de `ZENFISIO/pacientes/1.csv` e a execução direta do `PatientCsvParser` compilado da API confirmaram 138 registros válidos no formato previsto: UTF-8 com BOM, `;`, CRLF, campos entre aspas e 31 colunas. Somente as três colunas obrigatórias têm valores. A spec explicita esse layout e preserva o fluxo XLSX de agendamentos em contrato separado. A verificação não enviou o arquivo ao endpoint nem criou pacientes; autorização, unidade e resultado persistido continuam cobertos pelos testes sintéticos da API.
