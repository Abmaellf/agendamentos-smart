# Tasks

## 1. API de importação

- [x] 1.1 Criar parser e serviço CSV por linha com referência idempotente e isolamento por clínica; verificar testes de cabeçalho, linhas inválidas, nomes repetidos e reenvio.
- [x] 1.2 Expor endpoint ADMIN com validação de arquivo/unidade e resumo sem dados pessoais; verificar testes de permissão e contrato HTTP.
- [x] 1.3 Atualizar README dos módulos de importação no backend e verificar documentação contra o endpoint.

## 2. Frontend

- [x] 2.1 Criar mutação multipart e tipos de resumo; verificar testes do contrato do adaptador.
- [x] 2.2 Criar tela e acesso pela listagem de pacientes com unidade, CSV, estados e resultado; verificar testes RTL para ADMIN e BASIC.
- [x] 2.3 Atualizar README de pacientes/importações e verificar lint, build e testes afetados.

## 3. Integração

- [x] 3.1 Validar ambas as changes com `openspec validate importar-listagem-pacientes-csv --strict` e registrar resultados de testes backend/frontend sem enviar o CSV real.
- [x] 3.2 Conferir o anexo `ZENFISIO/pacientes/1.csv` contra a spec e executar o parser real da API sobre o arquivo, sem persistir pacientes; verificar cabeçalhos, 31 colunas, 138 linhas, datas e códigos sem expor valores pessoais.
- [x] 3.3 Recriar a spec do fluxo separado de pacientes para explicitar aceitação do CSV de 31 colunas, mapeamento, campos ignorados, segurança e resultado; verificar `openspec validate importar-listagem-pacientes-csv --strict` e coerência com código e testes existentes.

## Evidências da entrega

- Backend: `./mvnw -q -Dtest=PatientCsvParserTest,PatientCsvImportServiceIntegrationTest,PatientCsvImportControllerIntegrationTest test` passou (4 testes, PostgreSQL descartável); após ajuste de numeração, `PatientCsvParserTest` passou novamente.
- Frontend: 4 testes direcionados passaram; `npm run lint` e `npm run build` passaram.
- `openspec validate importar-listagem-pacientes-csv --strict` passou nos dois repositórios.
- O CSV real foi inspecionado apenas para estrutura e contagem; nenhuma linha foi enviada à API ou incluída em fixture versionada.
- Auditoria do anexo em 09/12/2026: 18.414 bytes, UTF-8 com BOM, `;`, campos entre aspas e CRLF; 31 colunas e 138 linhas regulares. `Código`, `Nome` e `Data de cadastro` estão preenchidos em todas as linhas; as outras 28 colunas estão vazias. Os 138 códigos são únicos, as datas atendem `dd/MM/yyyy HH:mm:ss` e os nomes/códigos respeitam o limite de 255 caracteres.
- O `PatientCsvParser` compilado da API foi executado diretamente sobre o anexo em memória: 138 linhas lidas, 0 campos obrigatórios/datas inválidos e 0 códigos repetidos. Isto confirma a compatibilidade de formato, não uma importação persistida na clínica.
- Após o ajuste da spec, `openspec validate importar-listagem-pacientes-csv --strict` passou e os 4 testes direcionados do frontend de importação CSV passaram; `git diff --check` não apontou erros.
- Após a reescrita da spec em 09/12/2026, a mesma validação estrita passou; os 4 testes direcionados do frontend passaram, e o parser compilado da API voltou a ler `1.csv` com 138 linhas, 0 dados obrigatórios/datas inválidos e 0 códigos repetidos. A leitura do serviço confirmou referência externa, associação de unidade, importação apenas de pacientes e resumo sem células pessoais.
- Revisão de aplicação em 09/12/2026: `openspec instructions apply` retornou `all_done` (9/9); as validações estritas da change passaram nos repositórios frontend e backend; 4 testes direcionados, `npm run build` e `npx eslint src/features/imports` passaram. O parser compilado da API leu novamente as 138 linhas do anexo sem erro de formato. `npm run lint` global falhou com 18 erros no arquivo não alterado `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`; nenhum erro foi reportado na feature de importação. Nenhum paciente foi persistido nesta revisão.
