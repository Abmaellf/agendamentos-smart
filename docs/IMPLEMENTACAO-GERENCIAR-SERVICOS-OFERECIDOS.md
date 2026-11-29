# Implementação da change `gerenciar-servicos-oferecidos`

## 1. Identificação da entrega

Este documento descreve, passo a passo, a implementação da change
`gerenciar-servicos-oferecidos` no frontend e no backend do Agendamentos Smart.
O objetivo é registrar o que existia antes, o que foi criado ou alterado, como
as partes se conectam, quais regras foram implementadas, quais decisões foram
tomadas e como a entrega foi verificada.

### Repositórios envolvidos

| Camada | Repositório | Responsabilidade nesta change |
| --- | --- | --- |
| Frontend | `agendamento-smart-web/agendamentos-smart` | Rota administrativa, submenu, filtros, grade, detalhe, formulário, confirmação de exclusão, cache e mensagens de interface. |
| Backend | `api-agendamento-smart-api/agendamento-smart-api` | API REST, autorização, isolamento por clínica, validações, persistência, migration, proteção de integridade e compatibilidade do catálogo existente. |
| Banco | PostgreSQL/Flyway | Tabela `SERVICE_OFFERING`, constraint de capacidade e chaves estrangeiras que preservam as relações existentes. |

### Estado final

- O cadastro administrativo está disponível em `/services/offerings`.
- O submenu `Serviços` contém `Serviços oferecidos` e continua contendo
  `Pacotes`.
- O CRUD administrativo usa `/api/service-offerings`.
- Todas as rotas administrativas novas estão protegidas por `ADMIN` no backend.
- A clínica é obtida da sessão autenticada; o cliente não escolhe o tenant.
- Serviços referenciados não podem ser excluídos fisicamente.
- `GET /api/services` e `PUT /api/services/{id}` continuam compatíveis com o
  catálogo operacional legado.
- A alteração de um serviço não reescreve duração ou preço já salvos em
  agendamentos históricos.
- A change possui 14/14 tarefas concluídas nos artefatos OpenSpec dos dois
  repositórios.
- A change foi validada, mas não foi arquivada, pois o pedido foi aplicar e
  documentar a implementação.

## 2. Problema existente antes da implementação

Antes da change, a entidade de domínio `ServiceOffering` e a tabela
`SERVICE_OFFERING` já existiam no backend. O registro possuía `id`,
`clinic_id`, `name`, `duration_minutes`, `price` e `capacity`.

Entretanto, a API possuía apenas o catálogo operacional `GET /api/services` e
um `PUT /api/services/{id}` legado que alterava parcialmente duração e preço.
Não existia um contrato administrativo próprio para:

1. listar serviços com paginação e filtros;
2. consultar o detalhe de um serviço;
3. criar um serviço;
4. editar todos os campos do serviço;
5. excluir um serviço com proteção contra referências.

No frontend, o agrupador de menu `Serviços` apresentava apenas `Pacotes`. Não
havia uma feature `src/features/services`, nem uma tela para administrar
`SERVICE_OFFERING`, nem uma integração específica com o cache do catálogo.

## 3. Resultado arquitetural

```text
Usuário ADMIN
    |
    v
AppSidebar -> /services/offerings -> AppLayout -> ServicesPage
                                                   |
                                      RTK Query / serviceOfferingsApi
                                                   |
                                                   v
                                  /api/service-offerings
                                                   |
                                  ServiceOfferingController
                                                   |
                                  ServiceOfferingService
                                  |       |       |
                                  |       |       +--> contagens de relações
                                  |       +----------> regras de domínio/tenant
                                  +------------------> ServiceOfferingRepository
                                                   |
                                                   v
                                            SERVICE_OFFERING

Agenda, profissionais e pacotes continuam usando:

RTK Query -> GET /api/services -> CatalogService -> SERVICE_OFFERING
```

A separação é intencional. O endpoint administrativo retorna paginação real e
exige `ADMIN`; o catálogo operacional mantém seu envelope e sua semântica para
não quebrar os consumidores existentes.

## 4. Planejamento OpenSpec

A mudança atravessa frontend, backend, contrato HTTP, banco e segurança. Por
isso, foi executada através da change OpenSpec
`gerenciar-servicos-oferecidos`.

### Artefatos

Em cada repositório existe:

```text
openspec/changes/gerenciar-servicos-oferecidos/
├── proposal.md
├── design.md
├── tasks.md
└── specs/
    └── service-offering-management/
        └── spec.md
```

No frontend também existe o delta de `application-shell-baseline`, porque a
change altera o submenu e a rota da casca autenticada.

### Decisões registradas

1. Criar um contrato administrativo separado em `/api/service-offerings`.
2. Preservar o catálogo legado `/api/services`.
3. Reutilizar `ConfigurableDataTable`, paginação, `PageContainer` e
   `PageHeader` no frontend.
4. Manter filtros e componentes específicos dentro de
   `src/features/services`.
5. Exigir `ADMIN` no servidor; o gate visual do frontend é somente melhoria de
   experiência e nunca substitui autorização.
6. Impedir exclusão quando houver vínculo com profissional, agendamento,
   pacote ou contrato.
7. Não criar exclusão em cascata, status ativo/inativo ou arquivamento lógico.
8. Não atualizar snapshots históricos de agendamentos quando o serviço for
   editado.

### Tarefas

| Bloco | Entrega |
| --- | --- |
| 1 | Contrato, persistência e domínio na API. |
| 2 | Feature frontend de Serviços oferecidos. |
| 3 | Shell, rota e integração com consumidores. |
| 4 | Verificação integrada. |

Os checkboxes foram atualizados com evidência real. A validação final foi:

```bash
openspec validate gerenciar-servicos-oferecidos --strict
```

Resultado nos dois repositórios:

```text
Change 'gerenciar-servicos-oferecidos' is valid
```

## 5. Modelo de dados e relações protegidas

### 5.1 Entidade utilizada

A entidade JPA existente continua representando a tabela
`SERVICE_OFFERING`; não foi criada uma segunda entidade:

```java
@Entity
@Table(name = "SERVICE_OFFERING")
public class ServiceOffering {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinic_id", nullable = false)
    private Clinic clinic;

    @Column(nullable = false)
    private String name;

    @Column(name = "duration_minutes", nullable = false)
    private Integer durationMinutes;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private Integer capacity;
}
```

### 5.2 Schema original e nova restrição

Antes, a migration que criou `SERVICE_OFFERING` limitava capacidade somente no
valor mínimo:

```sql
CONSTRAINT chk_service_offering_capacity
    CHECK (capacity >= 1)
```

Também já existiam:

```sql
CONSTRAINT uk_service_offering_clinic_name
    UNIQUE (clinic_id, name),

CONSTRAINT chk_service_offering_duration
    CHECK (duration_minutes BETWEEN 1 AND 480),

CONSTRAINT chk_service_offering_price
    CHECK (price >= 0)
```

Foi criada a migration
`V017__limit_service_offering_capacity.sql`:

```sql
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM SERVICE_OFFERING
        WHERE capacity < 1 OR capacity > 10
    ) THEN
        RAISE EXCEPTION
            'SERVICE_OFFERING contains capacity outside the supported range 1..10';
    END IF;
END
$$;

ALTER TABLE SERVICE_OFFERING
    DROP CONSTRAINT chk_service_offering_capacity;

ALTER TABLE SERVICE_OFFERING
    ADD CONSTRAINT chk_service_offering_capacity
        CHECK (capacity BETWEEN 1 AND 10);
```

O primeiro bloco faz pré-validação dentro da própria migration. Se houvesse
valor inválido, o Flyway abortaria sem converter, remover ou ajustar a massa.
A consulta executada no banco local retornou `invalid_capacity_rows = 0`.

### 5.3 Relações que impedem exclusão

| Relação | Tabela/entidade | Uso do serviço |
| --- | --- | --- |
| Profissional | `PROFESSIONAL_SERVICE` / `Professional.services` | Define quais serviços o profissional oferece. |
| Agendamento | `APPOINTMENT` / `Appointment.service` | Relaciona o agendamento ao serviço selecionado. |
| Pacote | `SERVICE_PACKAGE` / `ServicePackageDefinition.service` | Define o serviço principal do pacote. |
| Contrato | `PACKAGE_CONTRACT` / `PackageAppointmentContract.service` | Preserva o serviço contratado pelo paciente. |

As foreign keys continuam restritivas. A aplicação consulta as relações antes
da exclusão para retornar contrato estável; o banco continua sendo a última
barreira contra uma corrida entre a consulta e o `DELETE`.

## 6. Contrato HTTP implementado

### 6.1 Endpoints

| Método | Endpoint | Status | Ação |
| --- | --- | --- | --- |
| `GET` | `/api/service-offerings?page&size&name&durationMinutes&capacity` | `200` | Lista e filtra serviços da clínica autenticada. |
| `GET` | `/api/service-offerings/{id}` | `200` | Retorna o detalhe no escopo da clínica. |
| `POST` | `/api/service-offerings` | `201` | Cria um serviço. |
| `PATCH` | `/api/service-offerings/{id}` | `200` | Atualiza os quatro campos sem trocar o UUID. |
| `DELETE` | `/api/service-offerings/{id}` | `204` | Remove serviço sem referências. |

Todas as rotas são protegidas por:

```java
@RequestMapping("/api/service-offerings")
@PreAuthorize("hasRole('ADMIN')")
```

### 6.2 Parâmetros

| Parâmetro | Regra |
| --- | --- |
| `page` | Zero-based, padrão `0`, não negativo. |
| `size` | Padrão `10`, permitido de `1` a `100`. |
| `name` | Busca parcial case-insensitive. |
| `durationMinutes` | Filtro exato entre `1` e `480`. |
| `capacity` | Filtro exato entre `1` e `10`. |

Os filtros são combinados com `AND`; a ordenação é por `name` e depois `id`.

### 6.3 Request e response

```json
{
  "name": "Consulta inicial",
  "durationMinutes": 30,
  "price": "125.00",
  "capacity": 2
}
```

```json
{
  "id": "6d7a3d6a-3512-4b94-9dcb-5e2b3a5b0196",
  "name": "Consulta inicial",
  "durationMinutes": 30,
  "price": "125.00",
  "capacity": 2
}
```

### 6.4 Paginação

```json
{
  "content": [
    {
      "id": "6d7a3d6a-3512-4b94-9dcb-5e2b3a5b0196",
      "name": "Consulta inicial",
      "durationMinutes": 30,
      "price": "125.00",
      "capacity": 2
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1,
  "last": true
}
```

O envelope é produzido pelo `PageResponseDTO<T>` compartilhado:

```java
public record PageResponseDTO<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean last
) {
    public static <T> PageResponseDTO<T> from(Page<T> page) {
        return new PageResponseDTO<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isLast()
        );
    }
}
```

### 6.5 Erros

| Situação | HTTP | Código |
| --- | --- | --- |
| Campo inválido | `400` | `VALIDATION_ERROR` |
| Filtro fora do domínio | `400` | `SERVICE_OFFERING_FILTER_ERROR` |
| Paginação inválida | `400` | `SERVICE_OFFERING_PAGINATION_ERROR` |
| Nome duplicado | `409` | `SERVICE_OFFERING_NAME_CONFLICT` |
| Serviço referenciado | `409` | `SERVICE_IN_USE` |
| Usuário não `ADMIN` | `403` | `SERVICE_OFFERING_FORBIDDEN` |
| UUID fora da clínica/inexistente | `404` | `SERVICE_OFFERING_NOT_FOUND` |

## 7. Backend: implementação detalhada

### 7.1 DTOs

Arquivo novo: `src/main/java/com/agendamento/smart/dtos/serviceoffering/ServiceOfferingRequest.java`.

```java
public record ServiceOfferingRequest(
        @NotBlank(message = "Informe o nome do serviço.")
        @Size(max = 255, message = "O nome do serviço deve ter no máximo 255 caracteres.")
        String name,

        @NotNull(message = "Informe a duração do serviço.")
        @Min(value = 1, message = "A duração mínima é de 1 minuto.")
        @Max(value = 480, message = "A duração máxima é de 480 minutos.")
        Integer durationMinutes,

        @NotBlank(message = "Informe o preço do serviço.")
        @Pattern(
                regexp = "^(?:0|[1-9]\\d{0,7})(?:\\.\\d{2})$",
                message = "O preço deve ser informado com duas casas decimais.")
        String price,

        @NotNull(message = "Informe a capacidade do serviço.")
        @Min(value = 1, message = "A capacidade mínima é de 1 pessoa.")
        @Max(value = 10, message = "A capacidade máxima é de 10 pessoas.")
        Integer capacity
) {
}
```

Arquivo novo: `ServiceOfferingResponse.java`.

```java
public record ServiceOfferingResponse(
        UUID id,
        String name,
        Integer durationMinutes,
        String price,
        Integer capacity
) {
}
```

O backend não devolve a entidade JPA diretamente. O response limita o contrato,
evita expor relações lazy e serializa o preço como string com duas casas.

### 7.2 Repository: antes e depois

Antes, o repository possuía somente:

```java
public interface ServiceOfferingRepository extends JpaRepository<ServiceOffering, UUID> {
    List<ServiceOffering> findAllByClinicId(UUID clinicId);
    Optional<ServiceOffering> findByIdAndClinicId(UUID id, UUID clinicId);
}
```

Depois, passou a ter unicidade case-insensitive e consulta paginada:

```java
boolean existsByClinicIdAndNameIgnoreCase(UUID clinicId, String name);

boolean existsByClinicIdAndNameIgnoreCaseAndIdNot(
        UUID clinicId,
        String name,
        UUID id);

@Query("""
        select service from ServiceOffering service
        where service.clinic.id = :clinicId
          and (:durationMinutes is null or service.durationMinutes = :durationMinutes)
          and (:capacity is null or service.capacity = :capacity)
          and (coalesce(:name, '') = '' or lower(service.name) like lower(concat('%', :name, '%')))
        """)
Page<ServiceOffering> findPageByClinicIdAndFilters(
        @Param("clinicId") UUID clinicId,
        @Param("name") String name,
        @Param("durationMinutes") Integer durationMinutes,
        @Param("capacity") Integer capacity,
        Pageable pageable);
```

O `clinicId` permanece obrigatório em todas as consultas administrativas. A
edição ignora o próprio UUID na busca por duplicidade.

### 7.3 Serviço de domínio

Arquivo novo:
`src/main/java/com/agendamento/smart/service/ServiceOfferingService.java`.

#### Listagem

```java
@Transactional(readOnly = true)
public PageResponseDTO<ServiceOfferingResponse> findAll(
        User user,
        String name,
        Integer durationMinutes,
        Integer capacity,
        int page,
        int size) {
    requireAdmin(user);
    validatePagination(page, size);
    validateFilters(durationMinutes, capacity);

    String normalizedName = normalizeFilter(name);
    Page<ServiceOffering> services = serviceRepository.findPageByClinicIdAndFilters(
            clinicId(user),
            normalizedName,
            durationMinutes,
            capacity,
            PageRequest.of(
                    page,
                    size,
                    Sort.by(Sort.Direction.ASC, "name")
                            .and(Sort.by(Sort.Direction.ASC, "id"))));

    return PageResponseDTO.from(services.map(this::toResponse));
}
```

#### Criação e edição

```java
@Transactional
public ServiceOfferingResponse create(User user, ServiceOfferingRequest request) {
    requireAdmin(user);
    ServiceOffering service = new ServiceOffering();
    service.setId(UUID.randomUUID());
    service.setClinic(user.getClinic());
    apply(service, request, user, null);
    return toResponse(save(service));
}

@Transactional
public ServiceOfferingResponse update(
        User user,
        UUID id,
        ServiceOfferingRequest request) {
    requireAdmin(user);
    ServiceOffering service = findService(user, id);
    apply(service, request, user, id);
    return toResponse(save(service));
}
```

O `clinic` é obtido do usuário autenticado e não do corpo JSON. O UUID é criado
somente no cadastro e preservado na edição.

#### Validação e unicidade

```java
private void apply(
        ServiceOffering service,
        ServiceOfferingRequest request,
        User user,
        UUID currentId) {
    String normalizedName = normalizeName(request.name());
    validateDuration(request.durationMinutes());
    BigDecimal normalizedPrice = parsePrice(request.price());
    validateCapacity(request.capacity());

    UUID clinicId = clinicId(user);
    boolean duplicate = currentId == null
            ? serviceRepository.existsByClinicIdAndNameIgnoreCase(
                    clinicId, normalizedName)
            : serviceRepository.existsByClinicIdAndNameIgnoreCaseAndIdNot(
                    clinicId, normalizedName, currentId);
    if (duplicate) {
        throw duplicateName();
    }

    service.setName(normalizedName);
    service.setDurationMinutes(request.durationMinutes());
    service.setPrice(normalizedPrice);
    service.setCapacity(request.capacity());
}
```

O nome é aparado. Duração e capacidade são verificadas no serviço mesmo que o
DTO já tenha annotations, porque validação de entrada não substitui regra de
domínio.

#### Isolamento e erros

```java
private ServiceOffering findService(User user, UUID id) {
    return serviceRepository.findByIdAndClinicId(id, clinicId(user))
            .orElseThrow(() -> new DomainException(
                    "SERVICE_OFFERING_NOT_FOUND",
                    "Serviço não encontrado no escopo autorizado.",
                    HttpStatus.NOT_FOUND));
}

private void requireAdmin(User user) {
    if (user == null || user.getRole() != UserRole.ADMIN) {
        throw new DomainException(
                "SERVICE_OFFERING_FORBIDDEN",
                "Somente administradores podem gerenciar serviços oferecidos.",
                HttpStatus.FORBIDDEN);
    }
}
```

Um UUID de outra clínica não revela se o registro existe: a resposta é o mesmo
`404` utilizado para inexistência.

#### Preço

```java
private BigDecimal parsePrice(String price) {
    if (price == null || !price.matches(
            "^(?:0|[1-9]\\d{0,7})(?:\\.\\d{2})$")) {
        throw new DomainException(
                "SERVICE_OFFERING_VALIDATION_ERROR",
                "O preço deve ser informado com duas casas decimais.",
                HttpStatus.BAD_REQUEST);
    }
    return new BigDecimal(price).setScale(2, RoundingMode.UNNECESSARY);
}
```

O preço entra como string, é validado e convertido para `BigDecimal`; a saída
usa `setScale(2)` e `toPlainString()`.

O salvamento usa `saveAndFlush()` para detectar imediatamente a constraint de
unicidade. Se o banco rejeitar a gravação por `DataIntegrityViolationException`,
o serviço converte a falha para `SERVICE_OFFERING_NAME_CONFLICT`, evitando
expor uma exceção SQL ao cliente.

### 7.4 Exclusão protegida

```java
@Transactional
public void delete(User user, UUID id) {
    requireAdmin(user);
    ServiceOffering service = findService(user, id);
    UUID clinicId = clinicId(user);

    if (professionalRepository.countByClinicIdAndServicesId(clinicId, id) > 0
            || appointmentRepository.countByClinicIdAndServiceId(clinicId, id) > 0
            || packageRepository.countByClinicIdAndServiceId(clinicId, id) > 0
            || contractRepository.countByClinicIdAndServiceId(clinicId, id) > 0) {
        throw serviceInUse();
    }

    try {
        serviceRepository.delete(service);
        serviceRepository.flush();
    } catch (DataIntegrityViolationException exception) {
        throw serviceInUse();
    }
}
```

Métodos novos nos repositories:

```java
// ProfessionalRepository
long countByClinicIdAndServicesId(UUID clinicId, UUID serviceId);

// AppointmentRepository
long countByClinicIdAndServiceId(UUID clinicId, UUID serviceId);

// ServicePackageRepository
long countByClinicIdAndServiceId(UUID clinicId, UUID serviceId);

// PackageAppointmentContractRepository
long countByClinicIdAndServiceId(UUID clinicId, UUID serviceId);
```

O `flush()` força a tentativa dentro da transação e permite converter uma
violação concorrente de foreign key no mesmo `SERVICE_IN_USE`.

### 7.5 Controller

Arquivo novo:
`src/main/java/com/agendamento/smart/controller/serviceoffering/ServiceOfferingController.java`.

```java
@RestController
@RequestMapping("/api/service-offerings")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class ServiceOfferingController {

    private final ServiceOfferingService service;

    @GetMapping
    public PageResponseDTO<ServiceOfferingResponse> findAll(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) Integer durationMinutes,
            @RequestParam(required = false) Integer capacity,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return service.findAll(
                user, name, durationMinutes, capacity, page, size);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ServiceOfferingResponse> findById(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id) {
        return ResponseEntity.ok(service.findById(user, id));
    }

    @PostMapping
    public ResponseEntity<ServiceOfferingResponse> create(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ServiceOfferingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(user, request));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ServiceOfferingResponse> update(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id,
            @Valid @RequestBody ServiceOfferingRequest request) {
        return ResponseEntity.ok(service.update(user, id, request));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id) {
        service.delete(user, id);
    }
}
```

O controller faz apenas binding HTTP; as decisões ficam no serviço de domínio.

### 7.6 Compatibilidade do endpoint legado: antes e depois

O catálogo existente continuou no mesmo endpoint para não quebrar agenda,
profissionais e pacotes. A mudança foi concentrada no caminho administrativo.

Antes, `CatalogService.updateService` buscava a entidade e salvava diretamente:

```java
@Transactional
public ServiceOptionResponse updateService(
        User user,
        UUID id,
        UpdateServiceRequest request) {
    ServiceOffering service = serviceRepository
            .findByIdAndClinicId(id, user.getClinic().getId())
            .orElseThrow(DomainException::tenantResourceNotFound);
    if (request.durationMinutes() != null) {
        service.setDurationMinutes(request.durationMinutes());
    }
    if (request.price() != null) {
        service.setPrice(new BigDecimal(request.price()));
    }
    return toResponse(serviceRepository.save(service), tenantId(user));
}
```

Depois, o contrato legado continua recebendo o mesmo payload, mas delega as
regras compartilhadas:

```java
@Transactional
public ServiceOptionResponse updateService(
        User user,
        UUID id,
        UpdateServiceRequest request) {
    ServiceOffering service = serviceOfferingService
            .updateLegacy(user, id, request);
    return toResponse(service, tenantId(user));
}
```

O novo método `updateLegacy` altera somente duração e preço, validando-os com
as mesmas funções de domínio do CRUD administrativo. Nome e capacidade não
fazem parte do payload legado e não são modificados por essa rota.

Antes, o preço legado aceitava quantidade ilimitada de dígitos inteiros:

```java
@Pattern(regexp = "^(?:0|[1-9]\\d*)(?:\\.\\d{2})$")
String price
```

Depois, o regex foi alinhado ao `DECIMAL(10,2)` e recebeu mensagem explícita:

```java
@Pattern(
        regexp = "^(?:0|[1-9]\\d{0,7})(?:\\.\\d{2})$",
        message = "O preço deve ser informado com duas casas decimais.")
String price
```

O envelope de `GET /api/services` não foi alterado. Essa preservação permite
que o novo CRUD evolua sem exigir alteração simultânea nos selects de agenda e
pacotes.

## 8. Frontend: implementação detalhada

### 8.1 Contratos TypeScript

Antes, o frontend utilizava `ServiceOption` dentro do contrato da agenda, com
somente os campos necessários para selects. O cadastro administrativo precisava
de contrato próprio para duração, preço, capacidade, filtros e paginação.

Foi criado `src/@types/service.ts`:

```typescript
export interface ServiceOffering {
  id: string
  name: string
  durationMinutes: number
  price: string
  capacity: number
  tenantId?: string
}

export interface ServiceOfferingInput {
  name: string
  durationMinutes: number
  price: string
  capacity: number
}

export interface ServiceOfferingFilters {
  name?: string
  durationMinutes?: number
  capacity?: number
}

export interface ServiceOfferingListQuery extends ServiceOfferingFilters {
  page: number
  size: number
}

export interface ServiceOfferingPage {
  content: ServiceOffering[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}
```

`ServiceOption` não foi removido. Ele continua servindo aos selects da agenda
e dos pacotes; `ServiceOffering` representa o contrato administrativo.

### 8.2 Adaptador RTK Query

Foi criado `src/features/services/api/services.ts`. O adaptador aceita o
contrato paginado novo e também respostas legadas `{ content }` ou array:

```typescript
export function normalizeServiceOfferingPage(
  value: unknown,
  fallback: PageFallback = { page: 0, size: 10 },
): ServiceOfferingPage {
  const record = asRecord(value)
  const content = Array.isArray(value)
    ? (value as ServiceOffering[])
    : Array.isArray(record?.content)
      ? (record.content as ServiceOffering[])
      : []
  const hasPaginationMetadata =
    record &&
    typeof record.page === 'number' &&
    typeof record.size === 'number' &&
    typeof record.totalElements === 'number' &&
    typeof record.totalPages === 'number' &&
    typeof record.last === 'boolean'

  if (hasPaginationMetadata) {
    return {
      content,
      page: numberOr(record.page, fallback.page),
      size: numberOr(record.size, fallback.size),
      totalElements: numberOr(record.totalElements, content.length),
      totalPages: numberOr(record.totalPages, content.length ? 1 : 0),
      last: Boolean(record.last),
    }
  }

  return {
    content,
    page: 0,
    size: fallback.size,
    totalElements: content.length,
    totalPages: content.length ? 1 : 0,
    last: true,
  }
}
```

O query envia somente os filtros definidos:

```typescript
getServiceOfferings: builder.query<
  ServiceOfferingPage,
  ServiceOfferingListQuery | void
>({
  query: (params) => {
    const query = params ?? { page: 0, size: 10 }
    const { page, size, name, durationMinutes, capacity } = query

    return {
      url: '/api/service-offerings',
      params: {
        page,
        size,
        ...(name ? { name } : {}),
        ...(durationMinutes === undefined ? {} : { durationMinutes }),
        ...(capacity === undefined ? {} : { capacity }),
      },
    }
  },
  transformResponse: (value, _meta, arg) =>
    normalizeServiceOfferingPage(value, {
      page: arg?.page ?? 0,
      size: arg?.size ?? 10,
    }),
  providesTags: (result) => [
    { type: 'ServiceOffering', id: 'LIST' },
    ...(result?.content.map((item) => ({
      type: 'ServiceOffering' as const,
      id: item.id,
    })) ?? []),
  ],
}),
```

As mutations usam os endpoints novos e invalidam a lista administrativa e o
catálogo operacional:

```typescript
createServiceOffering: builder.mutation<ServiceOffering, ServiceOfferingInput>({
  query: (data) => ({
    url: '/api/service-offerings',
    method: 'POST',
    data,
  }),
  invalidatesTags: ['ServiceOffering', 'ServiceCatalog'],
}),

updateServiceOffering: builder.mutation<
  ServiceOffering,
  { id: string; data: ServiceOfferingInput }
>({
  query: ({ id, data }) => ({
    url: `/api/service-offerings/${id}`,
    method: 'PATCH',
    data,
  }),
  invalidatesTags: ['ServiceOffering', 'ServiceCatalog'],
}),

deleteServiceOffering: builder.mutation<void, string>({
  query: (id) => ({
    url: `/api/service-offerings/${id}`,
    method: 'DELETE',
  }),
  invalidatesTags: ['ServiceOffering', 'ServiceCatalog'],
}),
```

### 8.3 Cache global: antes e depois

Antes, `baseApi` não conhecia o tag administrativo:

```typescript
tagTypes: [
  'Appointment',
  'Session',
  'Profile',
  'PatientCatalog',
  'UnitCatalog',
  'ServiceCatalog',
  'ProfessionalCatalog',
  'ServicePackage',
],
```

Depois foi acrescentado:

```typescript
tagTypes: [
  'Appointment',
  'Session',
  'Profile',
  'PatientCatalog',
  'UnitCatalog',
  'ServiceCatalog',
  'ProfessionalCatalog',
  'ServiceOffering',
  'ServicePackage',
],
```

### 8.4 Schema do formulário

Foi criado `src/features/services/model/service-form-schema.ts`:

```typescript
const pricePattern = /^(?:0|[1-9]\d*)(?:\.\d{2})$/

export const serviceOfferingFormSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do serviço.'),
  durationMinutes: z.coerce
    .number()
    .int('Informe um número inteiro.')
    .min(1, 'Informe ao menos 1 minuto.')
    .max(480, 'A duração máxima é de 480 minutos.'),
  price: z.string().regex(pricePattern, 'Informe o valor no formato 0.00.'),
  capacity: z.coerce
    .number()
    .int('Informe um número inteiro.')
    .min(1, 'Informe ao menos 1 pessoa.')
    .max(10, 'A capacidade máxima é de 10 pessoas.'),
})

export type ServiceOfferingFormValues = z.input<
  typeof serviceOfferingFormSchema
>

export function toServiceOfferingInput(
  value: ServiceOfferingFormValues,
): ServiceOfferingInput {
  const parsed = serviceOfferingFormSchema.parse(value)

  return {
    name: parsed.name.trim(),
    durationMinutes: parsed.durationMinutes,
    price: parsed.price,
    capacity: parsed.capacity,
  }
}
```

O formulário aceita strings dos inputs HTML, converte duração e capacidade para
`number` e mantém preço como string para preservar duas casas.

O regex do frontend garante a forma textual com duas casas, mas a validação de
limite compatível com `DECIMAL(10,2)` é reforçada no backend. Portanto, a
validação da interface melhora o feedback, enquanto a API continua sendo a
autoridade definitiva para formato, domínio e persistência.

### 8.5 Filtro específico da feature

`ServiceTableFilter` usa estado de rascunho. A consulta somente acontece ao
clicar em `Filtrar`:

```tsx
function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  onApply({
    ...draft,
    name: draft.name?.trim() || undefined,
  })
}

function handleClear() {
  setDraft({})
  onClear()
}
```

Os campos são:

```tsx
<Input aria-label="Nome" />
<Input aria-label="Duração em minutos" type="number" min="1" max="480" />
<Input aria-label="Capacidade" type="number" min="1" max="10" />
```

O filtro fica desabilitado enquanto a query está em `isFetching`.

### 8.6 Grade reutilizando o componente compartilhado

O padrão de pacientes e pacotes utiliza `ConfigurableDataTable`. A feature
reutiliza esse componente e fornece colunas específicas:

```tsx
const columns: DataTableColumn<ServiceOffering>[] = [
  {
    id: 'name',
    label: 'Nome',
    className: 'font-medium',
    headerClassName: 'min-w-[220px]',
    render: (item) => item.name,
  },
  {
    id: 'duration',
    label: 'Duração',
    render: (item) => `${item.durationMinutes} min`,
  },
  {
    id: 'price',
    label: 'Preço',
    render: (item) => `R$ ${item.price}`,
  },
  {
    id: 'capacity',
    label: 'Capacidade',
    render: (item) => item.capacity,
  },
  {
    id: 'actions',
    label: 'Ações',
    render: (item) => (
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline">Detalhes</Button>
        <Button type="button" size="sm" variant="outline">Editar</Button>
        <Button type="button" size="sm" variant="outline">Excluir</Button>
      </div>
    ),
  },
]
```

O `ServiceTable` entrega skeleton, atualização acessível, estado vazio,
seleção de linha, ações e paginação compartilhada.

### 8.7 Detalhe, formulário e confirmação

Foram criados:

| Arquivo | Responsabilidade |
| --- | --- |
| `service-detail-panel.tsx` | Nome, duração, preço padrão, capacidade e ações. |
| `service-form-modal.tsx` | Criação/edição, valores iniciais, validação Zod e erros por campo. |
| `service-delete-dialog.tsx` | Confirmação, cancelamento e estado `Excluindo...`. |

Valores iniciais de criação:

```typescript
export function emptyServiceOfferingForm(): ServiceOfferingFormValues {
  return {
    name: '',
    durationMinutes: '60',
    price: '',
    capacity: '1',
  }
}
```

Valores de edição:

```typescript
function formFromService(item: ServiceOffering): ServiceOfferingFormValues {
  return {
    name: item.name,
    durationMinutes: String(item.durationMinutes),
    price: item.price,
    capacity: String(item.capacity),
  }
}
```

O modal limpa erros ao abrir, não salva durante mutation/carregamento e permite
cancelar sem alterar filtros, página ou seleção.

### 8.8 Página administrativa

`ServicesPage` coordena sessão, filtros, paginação, seleção, detalhe, modal,
exclusão, foco e toasts.

#### Gate de sessão

```tsx
const sessionQuery = useGetAppointmentSessionQuery()
const session = sessionQuery.data
const isAdmin = session?.user.role === 'ADMIN'

const services = useGetServiceOfferingsQuery(
  { ...filters, page, size: PAGE_SIZE },
  { skip: sessionQuery.isLoading || !isAdmin },
)
```

Estados de acesso:

```tsx
if (sessionQuery.isLoading) {
  return <main className="p-6" role="status">Carregando permissões...</main>
}

if (sessionQuery.isError || !session) {
  return (
    <main className="p-6" role="alert">
      Não foi possível identificar sua sessão.
    </main>
  )
}

if (!isAdmin) {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Serviços oferecidos</h1>
      <p className="mt-3">
        Somente administradores podem gerenciar serviços oferecidos.
      </p>
    </main>
  )
}
```

O query administrativo é pulado para `BASIC`; isso melhora UX, mas não é a
autorização definitiva.

#### Estado e preservação de contexto

```tsx
const [filters, setFilters] = useState<ServiceOfferingFilters>({})
const [page, setPage] = useState(0)
const [selectedId, setSelectedId] = useState<string | null>(null)
const [detailOpen, setDetailOpen] = useState(false)
const [editingId, setEditingId] = useState<string | null>(null)
const [modalOpen, setModalOpen] = useState(false)
const [deleteItem, setDeleteItem] = useState<ServiceOffering | null>(null)
const [deleteOpen, setDeleteOpen] = useState(false)
```

Ao aplicar ou limpar filtros, a página volta a zero e a seleção é removida:

```tsx
function applyFilters(nextFilters: ServiceOfferingFilters) {
  setFilters(nextFilters)
  setPage(0)
  setSelectedId(null)
  setDetailOpen(false)
}

function clearFilters() {
  setFilters({})
  setPage(0)
  setSelectedId(null)
  setDetailOpen(false)
}
```

O detalhe usa o item da lista enquanto busca o detalhe completo:

```tsx
const focusedId = editingId ?? selectedId
const detailQuery = useGetServiceOfferingQuery(focusedId ?? '', {
  skip: !focusedId,
})

const selectedListItem = items.find((item) => item.id === selectedId) ?? null
const selectedItem = selectedId
  ? detailQuery.data ?? selectedListItem
  : null
```

Se um refetch fizer o item sair da página, um efeito limpa a seleção e fecha o
detalhe.

#### Mutations, erros e foco

```tsx
async function submit(values: ServiceOfferingFormValues) {
  try {
    const data = toServiceOfferingInput(values)

    if (editingId) {
      await updateService({ id: editingId, data }).unwrap()
      toast.success('Serviço atualizado com sucesso.')
    } else {
      await createService(data).unwrap()
      toast.success('Serviço criado com sucesso.')
    }

    handleModalOpenChange(false)
  } catch (error) {
    toast.error(
      messageFrom(
        error,
        'Não foi possível salvar o serviço. Revise os dados e tente novamente.',
      ),
    )
  }
}
```

O erro `SERVICE_IN_USE` recebe mensagem específica:

```tsx
if (data?.code === 'SERVICE_IN_USE') {
  return 'Não é possível excluir este serviço porque ele possui relações existentes.'
}
```

O sucesso só é informado após `unwrap()` resolver. Os acionadores são guardados
para devolver foco ao fechar cada diálogo:

```tsx
const detailReturnFocus = useRef<HTMLElement | null>(null)
const modalReturnFocus = useRef<HTMLElement | null>(null)
const deleteReturnFocus = useRef<HTMLElement | null>(null)
```

### 8.9 Rota e submenu: antes e depois

Antes, `Router.tsx` não importava `ServicesPage` e havia somente a rota de
pacotes:

```tsx
import { PackagesPage } from '@/features/packages/pages/packages-page'

<Route path="/services/packages" element={<PackagesPage />} />
```

Depois:

```tsx
import { PackagesPage } from '@/features/packages/pages/packages-page'
import { ServicesPage } from '@/features/services/pages/services-page'

<Route path="/services/offerings" element={<ServicesPage />} />
<Route path="/services/packages" element={<PackagesPage />} />
```

Antes, o submenu era:

```tsx
{
  label: 'Serviços',
  icon: CircleHelp,
  children: [{ label: 'Pacotes', to: '/services/packages' }],
}
```

Depois:

```tsx
{
  label: 'Serviços',
  icon: CircleHelp,
  children: [
    { label: 'Serviços oferecidos', to: '/services/offerings' },
    { label: 'Pacotes', to: '/services/packages' },
  ],
}
```

### 8.10 MSW e testes frontend

O servidor MSW compartilhado recebeu:

```typescript
http.get('http://localhost:8080/api/service-offerings', () =>
  HttpResponse.json({ content: [] }),
),
```

Testes criados ou atualizados:

| Teste | Cobertura |
| --- | --- |
| `src/features/services/api/services.test.ts` | Paginação completa, `{ content }` legado e array. |
| `src/features/services/model/service-form-schema.test.ts` | Conversão e limites de duração, capacidade e preço. |
| `src/features/services/pages/services-page.test.tsx` | Grade, filtros, paginação, criação, validação, detalhe, edição, exclusão e BASIC. |
| `src/components/__tests__/app-sidebar.test.tsx` | Link do submenu e navegação pelo menu compacto. |

Exemplos verificados pelo teste da página:

```json
{
  "name": "Pilates",
  "durationMinutes": 60,
  "price": "150.00",
  "capacity": 1
}
```

```text
PATCH /api/service-offerings/service-1
```

## 9. Compatibilidade com agenda, profissionais e pacotes

### 9.1 Catálogo operacional preservado

A agenda continua usando o endpoint legado:

```typescript
getServices: builder.query<ServiceOption[], void>({
  query: () => ({ url: '/api/services' }),
  transformResponse: (response: unknown) =>
    contentOf(response as CollectionResponse<ServiceOption>),
  providesTags: ['ServiceCatalog'],
}),
```

O endpoint administrativo não substitui esse query. A separação mantém o
contrato `{ content: [...] }` que os selects de agenda e pacotes esperam.

### 9.2 Invalidação após mutation

As mutations administrativas usam:

```typescript
invalidatesTags: ['ServiceOffering', 'ServiceCatalog']
```

Depois de criar, alterar ou remover um serviço:

1. a lista administrativa é invalidada;
2. o detalhe associado é invalidado;
3. o catálogo usado por agenda e pacotes é invalidado;
4. a próxima leitura refaz o request com os dados atuais.

### 9.3 Snapshots de agendamentos

`Appointment` possui a relação com o serviço e seus próprios campos de
snapshot:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "service_id", nullable = false)
private ServiceOffering service;

@Column(name = "duration_minutes")
private Integer durationMinutes;

@Column(nullable = false, precision = 10, scale = 2)
private BigDecimal price;
```

Na criação, duração e preço são gravados no agendamento. Na edição de
`SERVICE_OFFERING`, nenhum `UPDATE APPOINTMENT` é executado.

O teste cria um agendamento com duração `30` e preço `125.00`, altera o serviço
para duração `60` e preço `200.00` e confirma:

```java
Appointment persisted = appointmentRepository
        .findById(appointmentId)
        .orElseThrow();

assertThat(persisted.getDurationMinutes()).isEqualTo(30);
assertThat(persisted.getPrice()).isEqualByComparingTo("125.00");
```

## 10. Testes de integração do backend

Arquivo criado:

```text
src/test/java/com/agendamento/smart/controller/serviceoffering/
└── ServiceOfferingControllerIntegrationTest.java
```

O teste usa PostgreSQL com Testcontainers, `MockMvc`, onboarding de clínicas,
repositories reais e tokens de usuários de clínicas isoladas.

### Cenário 1: CRUD completo

`createsFiltersDetailsUpdatesAndDeletesServiceWithinAdminScope` verifica:

1. `POST` retorna `201` com campos normalizados;
2. `GET` com nome, duração e capacidade retorna somente o item esperado;
3. a resposta possui metadados de paginação;
4. `GET /{id}` retorna o detalhe;
5. `PATCH` altera os quatro campos mantendo o UUID;
6. `PUT /api/services/{id}` aceita o payload parcial legado;
7. `DELETE` de serviço sem relações retorna `204`;
8. o registro é removido do repository.

### Cenário 2: validação, unicidade, paginação e tenant

`enforcesValidationUniquenessPaginationAndTenantAuthorization` verifica:

- nome duplicado case-insensitive: `409 SERVICE_OFFERING_NAME_CONFLICT`;
- capacidade `11`: `400 VALIDATION_ERROR`;
- preço `10` sem duas casas: `400 VALIDATION_ERROR`;
- falha de validação não altera o registro;
- `page=-1`: `400 SERVICE_OFFERING_PAGINATION_ERROR`;
- admin de outra clínica: `404 SERVICE_OFFERING_NOT_FOUND`;
- usuário não admin: `403` na listagem e na exclusão.

### Cenário 3: relações existentes

`rejectsDeletionForProfessionalAppointmentPackageAndContractReferences`
cria quatro serviços e adiciona, respectivamente, relação com profissional,
agendamento, pacote e contrato de pacote. Cada exclusão retorna `409
SERVICE_IN_USE` e o serviço continua presente.

### Cenário 4: histórico

`updatingServiceDoesNotRewriteHistoricalAppointmentSnapshot` confirma que a
edição do cadastro não modifica snapshots de duração e preço já gravados.

## 11. Documentação e READMEs atualizados

### Frontend

- `src/README.md`: Serviços oferecidos e pacotes passaram a ser fronteiras de
  domínio identificadas.
- `src/features/README.md`: `services` passou de planejado para implementado.
- `src/features/services/README.md`: rota, endpoints, campos, filtros,
  exclusão referenciada, catálogo e limitações.
- `src/components/AppSidebar/README.md`: submenu e gate administrativo.
- `docs/Arquitetura do Sistema.md`: rota, feature, endpoints, fluxo e pastas.

### Backend

- `docs/API_CADASTROS.md`: endpoints, payload, paginação, erros, exclusão
  protegida e catálogo legado.
- `docs/ARQUITETURA_DO_SISTEMA.md`: componente, modelo, endpoints, fluxo e
  migration.
- `src/main/java/com/agendamento/smart/service/README.md`:
  `ServiceOfferingService`.
- `src/main/java/com/agendamento/smart/repository/README.md`: filtros,
  unicidade e contagens de referências.
- `src/main/java/com/agendamento/smart/dtos/README.md`: DTOs administrativos.
- `src/main/java/com/agendamento/smart/controller/serviceoffering/README.md`:
  controller.
- `src/main/java/com/agendamento/smart/dtos/serviceoffering/README.md`:
  request/response.
- `src/main/java/com/agendamento/smart/model/serviceoffering/README.md`:
  entidade e tabela.
- `src/main/resources/db/migration/README.md`: registro da V017.

## 12. Verificações executadas

### Frontend

```bash
npm run lint
npm run test -- src/features/services/api/services.test.ts \
  src/features/services/model/service-form-schema.test.ts \
  src/features/services/pages/services-page.test.tsx \
  src/components/__tests__/app-sidebar.test.tsx
npm run build
```

Os testes da feature, da shell e o build foram aprovados conforme registrado na
tarefa `4.1`.

### Backend

Teste específico:

```bash
./mvnw -Dtest=ServiceOfferingControllerIntegrationTest test
```

Resultado:

```text
Tests run: 4, Failures: 0, Errors: 0, Skipped: 0
```

Verificação limpa completa:

```bash
./mvnw clean verify
```

Resultado:

```text
Tests run: 84, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

O Flyway validou e aplicou as 17 migrations, chegando à versão `v017`.

Também foram executados:

```bash
git diff --check
openspec validate gerenciar-servicos-oferecidos --strict
```

Ambos foram aprovados. O Maven informou um warning já existente no
`UserMapper` sobre `clinicUnit`; ele não impediu compilação, testes ou
empacotamento.

## 13. Inventário final de arquivos principais

### Frontend

```text
src/@types/service.ts
src/features/services/README.md
src/features/services/api/services.ts
src/features/services/api/services.test.ts
src/features/services/model/service-form-schema.ts
src/features/services/model/service-form-schema.test.ts
src/features/services/components/service-table-filter.tsx
src/features/services/components/service-table.tsx
src/features/services/components/service-detail-panel.tsx
src/features/services/components/service-form-modal.tsx
src/features/services/components/service-delete-dialog.tsx
src/features/services/pages/services-page.tsx
src/features/services/pages/services-page.test.tsx
src/Router.tsx
src/components/AppSidebar/index.tsx
src/components/__tests__/app-sidebar.test.tsx
src/lib/base-api.ts
src/test/server.ts
```

### Backend

```text
src/main/java/com/agendamento/smart/controller/serviceoffering/ServiceOfferingController.java
src/main/java/com/agendamento/smart/dtos/serviceoffering/ServiceOfferingRequest.java
src/main/java/com/agendamento/smart/dtos/serviceoffering/ServiceOfferingResponse.java
src/main/java/com/agendamento/smart/service/ServiceOfferingService.java
src/main/java/com/agendamento/smart/repository/ServiceOfferingRepository.java
src/main/java/com/agendamento/smart/repository/ProfessionalRepository.java
src/main/java/com/agendamento/smart/repository/AppointmentRepository.java
src/main/java/com/agendamento/smart/repository/ServicePackageRepository.java
src/main/java/com/agendamento/smart/repository/PackageAppointmentContractRepository.java
src/main/java/com/agendamento/smart/service/CatalogService.java
src/main/java/com/agendamento/smart/dtos/catalog/UpdateServiceRequest.java
src/main/resources/db/migration/V017__limit_service_offering_capacity.sql
src/test/java/com/agendamento/smart/controller/serviceoffering/ServiceOfferingControllerIntegrationTest.java
```

## 14. Passo a passo para reproduzir o fluxo local

### 14.1 Backend

1. Entre na raiz do backend:

   ```bash
   cd /home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api
   ```

2. Suba o PostgreSQL local conforme o README do backend.
3. Confirme que o banco possui `SERVICE_OFFERING`.
4. Execute `./mvnw clean verify` para migration, compilação e testes.
5. Autentique um usuário `ADMIN`.
6. Execute `POST /api/service-offerings` com o payload documentado.
7. Execute `GET /api/service-offerings` e confirme a paginação.
8. Execute `PATCH` para alterar o cadastro.
9. Execute `GET /api/services` para confirmar a compatibilidade do catálogo.
10. Tente excluir serviço referenciado e confirme `409 SERVICE_IN_USE`.
11. Tente excluir serviço sem relações e confirme `204`.

### 14.2 Frontend

1. Entre na raiz do frontend:

   ```bash
   cd /home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart
   ```

2. Configure `VITE_API_URL` apontando para a API.
3. Execute:

   ```bash
   npm install
   npm run dev -- --host 0.0.0.0
   ```

4. Entre com usuário `ADMIN`.
5. Abra `Serviços` e selecione `Serviços oferecidos`.
6. Teste filtros por nome, duração e capacidade.
7. Teste paginação quando houver mais de uma página.
8. Abra `Detalhes`.
9. Abra `Novo serviço`, valide e salve.
10. Edite um serviço e confirme a atualização.
11. Abra `Excluir` e confirme ou cancele.
12. Repita com uma sessão `BASIC` e confirme a mensagem de restrição e a
    ausência do botão `Novo serviço`.

## 15. Limites e decisões futuras

Esta change não implementa:

- status `ATIVO/INATIVO` para serviços;
- arquivamento lógico;
- exclusão em cascata;
- cadastro por unidade;
- alteração retroativa de agendamentos;
- novos vínculos de domínio além dos já existentes;
- substituição do catálogo operacional pelo endpoint administrativo.

Se o produto precisar desativar serviços com histórico, a evolução mais segura
será uma change própria para arquivamento lógico, definindo filtro de ativos,
comportamento dos selects da agenda, impacto nos pacotes e reativação.

## 16. Conclusão técnica

A change transformou `SERVICE_OFFERING`, antes utilizado principalmente como
registro de catálogo e por uma atualização parcial legada, em um módulo
administrativo completo e isolado por clínica.

O frontend segue a experiência visual de pacientes e pacotes, encapsula o
domínio em `src/features/services`, usa a grade e a paginação compartilhadas,
preserva o contexto da consulta e comunica estados remotos sem simular sucesso.

O backend expõe contrato administrativo explícito, valida os dados em duas
camadas, exige `ADMIN`, protege tenant e relações, e mantém o contrato legado.

A invalidação do cache conecta a manutenção administrativa ao catálogo de
agenda e pacotes, enquanto o teste de snapshot garante que a edição do cadastro
não modifica o histórico dos agendamentos. A entrega foi compilada, testada,
validada pelo OpenSpec e documentada sem alterar ou remover dados existentes.
