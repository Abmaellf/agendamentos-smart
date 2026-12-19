# Verificação da aplicação

## Frontend — 19/12/2026

Ambiente: checkout local do frontend; testes Vitest com MSW, sem API ou banco
compartilhado. Os testes de arquivos individuais foram executados em série para
evitar o limite de cinco segundos atingido por cinco cenários durante uma
execução concorrente com a compilação. Todos esses cenários passaram isolados.

| Comando | Resultado observado |
| --- | --- |
| `npm run test -- src/features/packages/pages/packages-page.test.tsx` | 18/18 passaram |
| `npm run test -- src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx` | 18/18 passaram |
| `npm run test -- src/features/packages/model/package-form-schema.test.ts src/features/packages/model/package-description.test.ts src/features/packages/api/packages.test.ts` | 23/23 passaram |
| `npm run test -- src/features/appointments/__tests__/agenda-cell-entry.integration.test.tsx` | 7/7 passaram |
| `./mvnw -q -DskipTests compile` na cópia descartável da API | passou |
| `JAVA_TOOL_OPTIONS=-javaagent:<byte-buddy-agent-1.15.11.jar> ./mvnw -q -Dtest=ServicePackageServiceTest,PackageAppointmentServiceTest test` no checkout da API | 14/14 passaram |
| `openspec validate padronizar-pacotes-e-replicacao-por-unidade --strict` no checkout da API | change válida |
| `git apply --check api-implementation.patch` no checkout da API | passou; o patch foi aplicado ao checkout da API |
| `git diff --check` no checkout da API | passou |
| `npx eslint src/features/packages src/features/appointments src/@types/appointment.ts src/test/builders/appointment.ts` | passou |
| `npm run build` | passou; Vite informou somente o aviso de tamanho do bundle |
| `git diff --check` | passou |
| `openspec validate padronizar-regras-e-replicacao-de-pacotes --strict` | change válida; ainda existem avisos informativos que impedem arquivar três deltas antes da promoção das changes de origem |

`npm run lint` falhou em 18 erros no arquivo já existente e não modificado
`.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`
(variáveis não usadas e `process` não definido). A verificação direcionada dos
arquivos da feature passou. O erro novo que surgiu no teste da página durante a
integração foi corrigido antes da verificação direcionada final.

Os testes de frontend usam respostas simuladas para `code`, `unitCode`,
`allowWeekDayEdit` e `replicatedPackages`. O código e os contratos correspondentes
foram aplicados ao checkout da API irmã; os testes direcionados passaram lá e
a compilação passou na cópia descartável baseada em `HEAD`. A alteração preexistente em
`api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/infra/security/SecurityConfiguration.java`
foi preservada. O patch revisável também está junto desta change. Nenhum banco
foi inicializado e a V002 não foi executada; os testes da API são unitários e
mockam os repositórios. Portanto, backfill, trigger/consulta JPQL em PostgreSQL e
integração real ainda não foram verificados.

## Pendências para integração e arquivamento

- Validar V002 e o backfill de códigos sequenciais por clínica em PostgreSQL
  descartável; esta verificação executa migration e exige autorização explícita
  do projeto. Até então, a evolução da API é código aplicado e unitariamente
  verificado, mas o esquema não está validado.
- Executar a tarefa 6.1 com frontend e API compatíveis em ambiente descartável.
- Promover as specs de origem indicadas em `design.md` e repetir a validação
  estrita antes de arquivar a change. O comando de validação retorna exit code
  zero hoje, mas os avisos de arquivamento continuam relevantes.
