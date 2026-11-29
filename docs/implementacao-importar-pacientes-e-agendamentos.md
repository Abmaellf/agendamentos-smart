# Implementação da change `importar-pacientes-e-agendamentos`

Este documento registra, como documentação de desenvolvimento, a implementação ponta a ponta da change OpenSpec `importar-pacientes-e-agendamentos` no front-end e no back-end do Agendamentos Smart.

O objetivo é importar pacientes e histórico de agendamentos de uma planilha XLSX para a clínica autenticada, aplicando defaults quando não houver informação compatível, sem duplicar registros e devolvendo um resumo revisável por linha.

> O arquivo `agendamentos_HLFOQ91PdINC.xlsx` foi usado como referência estrutural. Dados pessoais da planilha não são reproduzidos neste documento, não foram adicionados ao versionamento e não são devolvidos pela API.

## 1. Escopo e fontes de verdade

Repositórios envolvidos:

```text
front-end:
/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart

back-end:
/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api
```

A change ativa está em:

```text
openspec/changes/importar-pacientes-e-agendamentos/
├── proposal.md
├── design.md
├── tasks.md
└── specs/
    ├── application-shell-baseline/spec.md
    └── patient-appointment-import/spec.md
```

As tarefas foram concluídas e a validação OpenSpec estrita foi aprovada. A implementação seguiu a solicitação atual, a change, a spec base, a documentação dos módulos e o código/testes existentes.

## 2. Estrutura observada no arquivo

A planilha é um relatório de agendamentos. Os campos relevantes são:

| Grupo | Campos |
|---|---|
| Agendamento | `Status`, `Data`, `Hora Início`, `Hora Fim` |
| Paciente | `ID paciente`, `Paciente` |
| Profissional | `Profissional` |
| Opcionais | serviço/procedimento, unidade, preço, contato e outros campos do relatório |

Nem todo campo da origem tem equivalente compatível no domínio atual. Por isso, o parser usa os campos essenciais e reporta ausência, incompatibilidade ou default aplicado. Não foi implementado um mapeamento cego de todas as colunas.

## 3. Fluxo de execução

```text
ADMIN acessa a rota
  -> front-end carrega sessão, unidades e serviços
  -> ADMIN seleciona XLSX, unidade e serviço opcional
  -> front-end valida arquivo e envia multipart/form-data
  -> API valida ADMIN, clínica, unidade, serviço e arquivo
  -> parser lê a primeira aba e normaliza cabeçalhos/células
  -> cada linha é processada em transação independente
  -> paciente é criado/reutilizado
  -> serviço e duração são resolvidos
  -> status, horário, profissional e conflitos são tratados
  -> referências de origem garantem idempotência
  -> API devolve contadores, defaults, avisos e erros
  -> front-end mostra resultado total ou parcial
```

## 4. Contrato HTTP

### Endpoint

```http
POST /api/imports/patients-appointments
Content-Type: multipart/form-data
Authorization: Bearer <token-da-sessao>
```

Partes:

| Parte | Obrigatória | Tipo | Uso |
|---|---:|---|---|
| `file` | sim | arquivo | XLSX |
| `unitId` | não | UUID | Unidade de destino |
| `serviceId` | não | UUID | Serviço existente |
| `sourceSystem` | não | texto | Fonte; default `ZENFISIO` |

O tenant não é escolhido pelo cliente. A clínica é obtida do usuário autenticado; IDs enviados são apenas seletores que precisam pertencer a essa clínica.

### Resposta

```json
{
  "fileName": "agendamentos.xlsx",
  "sourceSystem": "ZENFISIO",
  "rowsSeen": 100,
  "patients": { "created": 42, "reused": 58 },
  "appointments": { "created": 91, "reused": 3 },
  "skipped": 6,
  "defaults": {
    "unitId": "uuid-da-unidade",
    "serviceId": "uuid-do-servico",
    "serviceCreated": true,
    "durationMinutes": 55,
    "price": "0.00",
    "capacity": 10
  },
  "warnings": [
    { "row": 12, "code": "PROFESSIONAL_NOT_RESOLVED", "message": "Profissional não resolvido de forma única." }
  ],
  "errors": [
    { "row": 27, "code": "PATIENT_AMBIGUOUS", "message": "Paciente ambíguo." }
  ]
}
```

O resumo não contém CPF, contatos, tokens nem o conteúdo integral das células pessoais.

## 5. Regras funcionais

### Arquivo e cabeçalhos

- Somente XLSX OOXML.
- Extensão `.xlsx`, arquivo não vazio e máximo de 10 MB.
- Máximo configurado no servidor: 10.000 linhas.
- Primeira aba do workbook.
- Cabeçalho localizado entre as primeiras 20 linhas não vazias.
- Cabeçalhos normalizados por acentos, espaços e capitalização.
- Obrigatórios: `Status`, `Data`, `Hora Início`, `Paciente`.
- Opcionais: `ID paciente`, `Hora Fim`, `Profissional`.

### Status, data e duração

| Origem | Interno |
|---|---|
| `Agendado` | `AGENDADO` |
| `Atendido` | `FINALIZADO` |
| `Cancelado` | `CANCELADO` |
| `Faltou` / `Não atendido` | `FALTA` |
| desconhecido | `AGENDADO` + aviso |

São aceitas datas `dd/MM/uuuu`, datas ISO locais e células de data numéricas compatíveis do Apache POI. São aceitos horários `H:mm` e `H:mm:ss`. A data/hora vira um instante no fuso da unidade. Datas passadas são permitidas para preservar histórico.

`Hora Fim` válida entre 1 e 480 minutos após o início preserva a duração. Se estiver ausente ou inválida, aplica-se 55 minutos e o resumo recebe aviso.

### Unidade, serviço e profissional

Unidade, nesta ordem:

1. `unitId` da requisição, se pertencer à clínica;
2. unidade ativa da sessão;
3. primeira unidade ativa da clínica.

Sem serviço compatível, o sistema usa ou cria:

```text
nome: Atendimento importado
duração: 55 minutos
preço: 0.00
capacidade: 10
```

O profissional só é relacionado quando a correspondência é única dentro da clínica, unidade e serviço. Caso contrário, o agendamento é criado sem profissional, com aviso.

### Pacientes e idempotência

O paciente é resolvido por:

1. `(clínica, fonte, ID externo)`;
2. nome normalizado dentro da unidade, quando não há ID.

ID repetido reutiliza paciente. Nome ambíguo produz `PATIENT_AMBIGUOUS` e não cria agendamento. Se o mesmo ID externo aparecer com outro nome, produz `PATIENT_REFERENCE_NAME_MISMATCH`; a referência existente não é alterada.

Agendamentos usam uma chave SHA-256 determinística baseada em fonte, unidade, identidade do paciente, data e hora inicial. O mesmo arquivo/lógica é contabilizado como reutilizado, sem duplicata.

### Processamento parcial

Cada linha válida usa uma transação `REQUIRES_NEW`. Assim, uma linha inválida não desfaz as linhas válidas anteriores ou posteriores. A linha que falha não deixa paciente ou agendamento parcial.

## 6. Back-end: implementação detalhada

### 6.1 Dependência XLSX

#### Como era

Não havia dependência nem parser dedicado para XLSX.

#### Como está hoje

Em `pom.xml`:

```xml
<dependency>
    <groupId>org.apache.poi</groupId>
    <artifactId>poi-ooxml</artifactId>
    <version>5.4.1</version>
</dependency>
```

O Apache POI lê workbook OOXML, texto, números e datas sem depender de conversão manual externa.

### 6.2 Limites de upload

#### Como era

Não havia configuração específica de importação.

#### Como está hoje

Em `src/main/resources/application.yaml`:

```yaml
spring:
  servlet:
    multipart:
      max-file-size: 10MB
      max-request-size: 11MB

imports:
  patients-appointments:
    max-file-bytes: 10485760
    max-rows: 10000
```

O request é um pouco maior que o arquivo para acomodar as partes multipart. O parser também valida o tamanho.

### 6.3 Migration

#### Como era

Não havia tabela para associar IDs externos a pacientes nem linhas importadas a agendamentos.

#### Como está hoje

Foi criada:

```text
src/main/resources/db/migration/V018__create_patient_appointment_import_references.sql
```

Ela cria `PATIENT_IMPORT_REFERENCE` e `APPOINTMENT_IMPORT_REFERENCE`, chaves/índices por clínica, unicidade por fonte/ID externo e unicidade por fonte/`row_key`.

```text
(clinic_id, source_system, external_patient_id) -> patient_id
(clinic_id, source_system, row_key)             -> appointment_id
```

### 6.4 Controller

#### Como era

Não existia endpoint de importação.

#### Como está hoje

Arquivo: `src/main/java/com/agendamento/smart/controller/dataimport/PatientAppointmentImportController.java`.

```java
@RestController
@RequestMapping("/api/imports")
@RequiredArgsConstructor
public class PatientAppointmentImportController {
    private final PatientAppointmentImportService importService;

    @PostMapping(
            value = "/patients-appointments",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PatientAppointmentImportResponse> importPatientsAndAppointments(
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) UUID unitId,
            @RequestParam(required = false) UUID serviceId,
            @RequestParam(required = false) String sourceSystem,
            @AuthenticationPrincipal User user) {
        PatientAppointmentImportRequest request =
                new PatientAppointmentImportRequest(file, unitId, serviceId, sourceSystem);
        return ResponseEntity.ok(importService.importData(request, user));
    }
}
```

O controller exige arquivo, recebe seletores opcionais, injeta a sessão autenticada e delega. Ele não autoriza tenant por parâmetro do cliente.

### 6.5 DTOs

#### Como era

Não havia contrato específico de request/response/issues.

#### Como está hoje

```java
public record PatientAppointmentImportRequest(
        MultipartFile file, UUID unitId, UUID serviceId, String sourceSystem) {}

public record PatientAppointmentImportResponse(
        String fileName,
        String sourceSystem,
        int rowsSeen,
        ImportCountResponse patients,
        ImportCountResponse appointments,
        int skipped,
        ImportDefaultsResponse defaults,
        List<ImportIssueResponse> warnings,
        List<ImportIssueResponse> errors) {
    public PatientAppointmentImportResponse {
        warnings = List.copyOf(warnings);
        errors = List.copyOf(errors);
    }
}

public record ImportCountResponse(int created, int reused) {}

public record ImportIssueResponse(int row, String code, String message) {}
```

`ImportDefaultsResponse` contém unidade, serviço, indicação de serviço criado, duração, preço e capacidade. As listas do response são copiadas defensivamente.

### 6.6 Parser

Arquivo: `service/dataimport/XlsxPatientAppointmentParser.java`.

O parser abre a primeira aba, localiza cabeçalho nas primeiras 20 linhas, normaliza os nomes e exige os quatro campos mínimos. Datas e horas são convertidas para tipos Java; erros de uma linha não interrompem linhas independentes.

Trecho representativo do cabeçalho:

```java
private String normalizeHeader(String value) {
    return Normalizer.normalize(value, Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "")
            .trim()
            .replaceAll("\\s+", " ")
            .toLowerCase(Locale.ROOT);
}
```

Trecho representativo do fallback:

```java
if (start != null && end != null) {
    long minutes = Duration.between(start, end).toMinutes();
    if (minutes >= 1 && minutes <= 480) {
        return new DurationResolution((int) minutes, List.of());
    }
}
return new DurationResolution(
        55,
        List.of(issue(row, "DURATION_DEFAULTED",
                "Hora Fim ausente ou inválida; duração padrão de 55 minutos aplicada.")));
```

### 6.7 Serviço de importação

Arquivo: `service/dataimport/PatientAppointmentImportService.java`.

O serviço:

- exige ADMIN;
- obtém a clínica do usuário;
- resolve unidade e serviço dentro do tenant;
- cria/reutiliza o fallback;
- chama o parser;
- processa cada linha em transação independente;
- resolve paciente e referência externa;
- resolve profissional opcional;
- cria/reutiliza agendamento;
- usa o serviço de conflitos;
- monta resposta sem PII.

Unidade/serviço são validados antes da primeira gravação. Recurso de outra clínica retorna `TENANT_RESOURCE_NOT_FOUND` e não importa linhas.

### 6.8 Conflitos compartilhados

#### Como era

Regras de conflito estavam concentradas no `AppointmentService` do fluxo manual.

#### Como está hoje

Foi criado `service/appointment/AppointmentConflictService.java`. O fluxo manual e o importador delegam a ele. Estados ativos, como `AGENDADO` e `ATENDENDO`, verificam conflito de paciente, profissional e capacidade. Estados históricos não ocupam capacidade operacional futura.

### 6.9 Exceções e códigos

O `ApiExceptionHandler` trata part multipart ausente e arquivo acima do limite como `IMPORT_FILE_INVALID`. A mesma categoria cobre extensão, corrupção e cabeçalho incompatível.

Principais códigos:

| Código | Resultado |
|---|---|
| `IMPORT_FILE_INVALID` | Requisição/planilha inválida |
| `TENANT_RESOURCE_NOT_FOUND` | Unidade/serviço fora da clínica |
| `PATIENT_AMBIGUOUS` | Mais de um paciente possível |
| `PATIENT_REFERENCE_NAME_MISMATCH` | ID já associado a outro nome |
| `PROFESSIONAL_NOT_RESOLVED` | Aviso; segue sem profissional |
| `DURATION_DEFAULTED` | Aviso; usa 55 minutos |
| código de conflito vigente | Linha ativa rejeitada |

## 7. Front-end: implementação detalhada

### 7.1 Tipos

#### Como era

Não existiam tipos para input, contadores, defaults, issues ou resumo.

#### Como está hoje

Arquivo: `src/@types/data-import.ts`.

```ts
export interface PatientAppointmentImportInput {
  file: File
  unitId?: string
  serviceId?: string
  sourceSystem?: string
}

export interface ImportCount { created: number; reused: number }

export interface ImportDefaults {
  unitId: string
  serviceId: string
  serviceCreated: boolean
  durationMinutes: number
  price: string
  capacity: number
}

export interface ImportIssue {
  row: number
  code: string
  message: string
}

export interface PatientAppointmentImportSummary {
  fileName: string
  sourceSystem: string
  rowsSeen: number
  patients: ImportCount
  appointments: ImportCount
  skipped: number
  defaults: ImportDefaults
  warnings: ImportIssue[]
  errors: ImportIssue[]
}
```

### 7.2 API e multipart

#### Como era

Não havia mutation para o endpoint.

#### Como está hoje

Arquivo: `src/features/imports/api/imports.ts`.

```ts
export function toImportFormData(input: PatientAppointmentImportInput) {
  const formData = new FormData()
  formData.append('file', input.file, input.file.name)
  if (input.unitId) formData.append('unitId', input.unitId)
  if (input.serviceId) formData.append('serviceId', input.serviceId)
  if (input.sourceSystem) formData.append('sourceSystem', input.sourceSystem)
  return formData
}

importPatientsAppointments: builder.mutation<
  PatientAppointmentImportSummary,
  PatientAppointmentImportInput
>({
  query: (input) => ({
    url: '/api/imports/patients-appointments',
    method: 'POST',
    data: toImportFormData(input),
  }),
  transformResponse: normalizeImportSummary,
  invalidatesTags: [
    { type: 'Appointment', id: 'LIST' },
    { type: 'PatientCatalog', id: 'LIST' },
    'ServiceCatalog',
  ],
})
```

Após sucesso, pacientes, agendamentos e serviços são invalidados para refletir a importação nas telas existentes.

### 7.3 Normalização defensiva

`normalizeImportSummary` valida strings obrigatórias, inteiros não negativos, contadores, defaults, preço e issues. Campos desconhecidos não são copiados para o estado da tela. Preço numérico vira string com duas casas; issues inválidas são descartadas da apresentação.

Isso mantém o front-end dependente de um contrato mínimo e evita exibir campos pessoais inesperados.

### 7.4 Página

#### Como era

Não havia rota, formulário, preview de defaults ou resumo visual.

#### Como está hoje

Arquivo: `src/features/imports/pages/patient-appointment-import-page.tsx`.

Constantes:

```ts
const MAX_FILE_BYTES = 10 * 1024 * 1024
const SOURCE_SYSTEM = 'ZENFISIO'
```

Validação local:

```ts
function validateFile(file: File) {
  if (!file.name.toLocaleLowerCase('pt-BR').endsWith('.xlsx')) {
    return 'Selecione um arquivo com extensão .xlsx.'
  }
  if (file.size === 0) return 'O arquivo selecionado está vazio.'
  if (file.size > MAX_FILE_BYTES) {
    return 'O arquivo deve ter no máximo 10 MB.'
  }
  return null
}
```

A página carrega sessão, unidades e serviços; só consulta catálogos para ADMIN; seleciona unidade ativa; permite serviço opcional; envia fonte `ZENFISIO`; mostra loading, erro, sucesso e resultado parcial.

Antes do envio, apresenta:

```text
Fonte: ZENFISIO
Unidade: ativa ou primeira unidade ativa
Serviço fallback: Atendimento importado
Duração fallback: 55 minutos
Preço fallback: R$ 0,00
Capacidade fallback: 10
Profissional: ausente quando não houver correspondência única
```

O resumo mostra pacientes criados/reutilizados, agendamentos criados/reutilizados, linhas ignoradas, defaults, avisos e erros em tabela com linha, código e mensagem. Com erro ou linha ignorada, o título informa conclusão parcial. O reset limpa o input e o estado.

### 7.5 Rota e sidebar

#### Como era

Não havia rota nem entrada de navegação.

#### Como está hoje

Em `src/Router.tsx`:

```tsx
{
  path: '/imports/patients-appointments',
  element: <PatientAppointmentImportPage />,
}
```

Em `src/components/AppSidebar/index.tsx`:

```tsx
{
  title: 'Importar pacientes e agendamentos',
  url: '/imports/patients-appointments',
  icon: FileUp,
  available: true,
}
```

O item respeita rota ativa, navegação compacta e os testes existentes.

### 7.6 BASIC e erros

Para BASIC, a tela mostra que a operação é administrativa e não exibe o controle de upload. Isso é apenas UX; a autoridade real permanece no endpoint protegido por `@PreAuthorize`.

Arquivo `src/features/imports/model/import-errors.ts` traduz `FETCH_ERROR`, `IMPORT_FILE_INVALID`, `TENANT_RESOURCE_NOT_FOUND`, `IMPORT_FORBIDDEN`/403 e falhas genéricas para mensagens operacionais.

## 8. Testes e evidências

### Back-end

Foram cobertos parser, cabeçalhos, datas, horas, duração, status, limite de linhas, endpoint multipart, ADMIN/BASIC, isolamento de tenant, resposta sem PII, criação/reutilização, idempotência, processamento parcial, conflitos e mudança de nome do ID externo.

Comando executado:

```bash
./mvnw clean verify
```

Resultado: 104 testes aprovados, 0 falhas, 0 erros e 0 ignorados; build concluído e migration V018 aplicada no cenário de integração.

Há somente um warning preexistente do MapStruct sobre `clinicUnit` em `UserMapper`.

### Front-end

Comandos executados:

```bash
npm test
npm run lint
npm run build
```

Resultado: 33 arquivos de teste e 210 testes aprovados; lint e build aprovados. O Vite emitiu apenas aviso de chunk acima de 500 kB.

Testes da change verificam multipart, normalização de resposta, remoção de campos pessoais, defaults ADMIN, ausência de upload para BASIC, extensão/tamanho, resumo parcial, rota e sidebar.

### OpenSpec

```bash
openspec validate importar-pacientes-e-agendamentos --strict
```

Resultado: aprovado.

## 9. Arquivos principais

Front-end:

```text
src/@types/data-import.ts
src/features/imports/api/imports.ts
src/features/imports/api/imports.test.ts
src/features/imports/model/import-errors.ts
src/features/imports/pages/patient-appointment-import-page.tsx
src/features/imports/__tests__/patient-appointment-import-page.test.tsx
src/features/imports/README.md
src/Router.tsx
src/components/AppSidebar/index.tsx
src/components/__tests__/app-sidebar.test.tsx
src/README.md
src/features/README.md
```

Back-end:

```text
pom.xml
src/main/resources/application.yaml
src/main/resources/db/migration/V018__create_patient_appointment_import_references.sql
src/main/resources/db/migration/README.md
src/main/java/com/agendamento/smart/controller/dataimport/PatientAppointmentImportController.java
src/main/java/com/agendamento/smart/controller/dataimport/README.md
src/main/java/com/agendamento/smart/dtos/dataimport/*.java
src/main/java/com/agendamento/smart/dtos/dataimport/README.md
src/main/java/com/agendamento/smart/service/dataimport/XlsxPatientAppointmentParser.java
src/main/java/com/agendamento/smart/service/dataimport/PatientAppointmentImportService.java
src/main/java/com/agendamento/smart/service/dataimport/README.md
src/main/java/com/agendamento/smart/service/appointment/AppointmentConflictService.java
src/main/java/com/agendamento/smart/service/appointment/AppointmentService.java
src/main/java/com/agendamento/smart/repository/*ImportReferenceRepository.java
src/main/java/com/agendamento/smart/controller/ApiExceptionHandler.java
```

## 10. Exemplo de chamada

```bash
curl --request POST \
  --url http://localhost:8080/api/imports/patients-appointments \
  --header 'Authorization: Bearer <token>' \
  --form 'file=@agendamentos.xlsx' \
  --form 'unitId=<uuid-da-unidade>' \
  --form 'sourceSystem=ZENFISIO'
```

Não se deve enviar `clinicId` para escolher tenant; a clínica vem da sessão.

## 11. Cuidados operacionais e limites

- A validação do browser melhora UX, mas a API sempre valida novamente.
- Reenviar a mesma origem e linha é seguro por causa da idempotência.
- Alteração de nome para o mesmo ID externo é erro deliberado; não há atualização automática.
- Unidade/serviço fora da clínica abortam antes da primeira gravação.
- Profissional não resolvido é aviso; paciente, data, hora inicial, ambiguidade e conflito podem invalidar a linha.
- Não existe rollback global nem botão de desfazer; a unidade de processamento é a linha.
- O arquivo de referência não foi versionado.
- Não foi feito deploy, commit ou push.

## 12. Resumo antes/depois

| Área | Antes | Depois |
|---|---|---|
| API | Sem endpoint | POST multipart protegido por ADMIN |
| XLSX | Sem parser | Apache POI, cabeçalhos normalizados e validação |
| Pacientes | Sem referência externa | Reutilização por fonte/ID ou nome único |
| Agendamentos | Sem idempotência | `rowKey` e referências únicas |
| Defaults | Não definidos | Unidade, serviço, 55 min, R$ 0,00 e capacidade 10 |
| Conflitos | Só fluxo manual | Serviço compartilhado com importação |
| Falhas | Sem resumo por linha | Avisos/erros com linha e código |
| Front-end | Sem tela | Rota, formulário, preview, loading e resumo |
| Atualização | Sem invalidação | Catálogos de pacientes, agenda e serviços invalidados |
| Verificação | Sem cobertura da change | Unitários, integração, UI, lint, build e OpenSpec |

A implementação final atende ao fluxo completo sem mesclar pacientes por identificadores incompatíveis, sem duplicar reprocessamentos e sem expor dados pessoais desnecessários.
