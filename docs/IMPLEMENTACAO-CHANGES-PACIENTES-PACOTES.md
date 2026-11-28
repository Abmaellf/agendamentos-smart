# Implementação das Changes de Pacientes e Listagens Padronizadas

## 1. Identificação da entrega

Este documento descreve, como documentação técnica de desenvolvimento, a
implementação completa das duas changes coordenadas:

1. **API irmã**: completar-crud-e-filtro-de-pacientes.
2. **Frontend**: padronizar-datatable-pacientes-pacotes.

| Item | Repositório | Escopo |
| --- | --- | --- |
| Backend | api-agendamento-smart-api/agendamento-smart-api | Completar a leitura e a manutenção administrativa de pacientes, incluindo filtro server-side por unidade e situação |
| Frontend | agendamento-smart-web/agendamentos-smart | Criar a tabela configurável compartilhada e migrar pacientes e pacotes para ela |

Data da documentação: **28/11/2026**.

O documento foi escrito a partir do código implementado, dos testes executados,
dos READMEs atualizados e dos artefatos OpenSpec. Os trechos de código são
recortes dos arquivos atuais; os links apontam para a implementação completa.

## 2. Resultado final

Ao final da entrega:

- o backend passou a persistir a situação do paciente em
  PATIENT.active;
- a API passou a expor status como ATIVO ou INATIVO;
- GET /patient/list passou a aceitar name, unitId e status;
- o filtro de unidade passou a ser resolvido no servidor, respeitando clínica,
  tenant e papel do usuário;
- foi criado GET /patient/{id};
- foi criado PATCH /patient/{id} para edição administrativa;
- foi criado PATCH /patient/{id}/status para ativação/inativação;
- não foi criado DELETE /patient/{id};
- o frontend passou a usar a tabela genérica ConfigurableDataTable;
- o primeiro cabeçalho de pacotes foi alterado de Pacote para Nome;
- a grade de pacientes passou a exibir somente Nome, Unidade, Situação e
  Ações;
- os filtros de pacientes passaram a ser somente Nome, Unidade e Situação;
- edição e ativação/inativação de pacientes passaram a usar endpoints reais da
  API;
- os fluxos de cadastro existentes e os contratos de pacotes foram
  preservados;
- todos os testes finais, lint, build e validações OpenSpec passaram.

## 3. Problema existente antes da implementação

### 3.1 Frontend antes da change

As telas de pacientes e pacotes tinham implementações paralelas de:

- estrutura HTML da tabela;
- cabeçalhos;
- linhas de carregamento;
- estado vazio;
- atualização assíncrona;
- seleção da linha;
- navegação por teclado;
- paginação;
- overflow horizontal;
- retorno de foco para modais.

A tela de pacotes possuía uma tabela mais completa, mas o primeiro cabeçalho
era Pacote. A tela de pacientes possuía uma tabela diferente, com campos que
não correspondiam ao domínio ou ao contrato disponível:

| Cabeçalho anterior de pacientes | Problema |
| --- | --- |
| Detalhes sem texto visível | Exigia interpretação visual e não era uma coluna de domínio |
| Código | Era útil no detalhe, mas não fazia parte da grade solicitada |
| Paciente | Não seguia o rótulo comum desejado, que deveria ser Nome |
| Serviço principal | Não havia contrato confiável para a grade de pacientes |
| Status | O contrato não tinha situação persistida confiável |
| Data de cadastro | Deveria permanecer no detalhe, não na grade |
| Ações | Existia visualmente, mas não estava conectado a operações completas |

Os tipos do frontend também carregavam:

- EM_ATENDIMENTO, embora esse estado não fosse uma situação persistida de
  paciente;
- serviceId nos filtros da listagem de pacientes;
- PatientServiceOption para um filtro que não deveria existir na grade;
- somente o endpoint de cadastro e listagem, sem detalhe, edição ou situação.

### 3.2 Backend antes da change

O controller de pacientes expunha somente:

- GET /patient/list;
- POST /patient/save.

A listagem aceitava apenas o filtro de nome. A unidade era resolvida
internamente para usuários básicos, mas o administrador não conseguia filtrar
explicitamente por uma unidade. A situação não existia na entidade, portanto o
campo status podia ser nulo no DTO.

Também não existiam:

- coluna de situação em PATIENT;
- GET /patient/{id};
- PATCH /patient/{id};
- PATCH /patient/{id}/status;
- validação de status ATIVO/INATIVO;
- testes de edição e ativação/inativação;
- contrato Postman para a manutenção completa.

O backend antigo do filtro era essencialmente:

~~~java
@GetMapping("/list")
@PreAuthorize("hasAnyRole('ADMIN', 'USER')")
public ResponseEntity<PageResponseDTO<PatientResponseDTO>> findAllPatient(
        @PageableDefault(
                size = 5,
                sort = "code",
                direction = Sort.Direction.ASC)
        Pageable pageable,
        @RequestParam(required = false) String name,
        Authentication authentication) {
    PageResponseDTO<PatientResponseDTO> response =
            patientService.findAllPatient(pageable, name, authentication);
    return ResponseEntity.ok(response);
}
~~~

O service antigo escolhia entre duas queries:

~~~java
Page<Patient> patientPage = unitScopeService.isAdmin(user)
        ? patientRepository.findPageByClinicIdAndName(
                clinicId,
                normalizedName,
                pageable)
        : patientRepository.findPageByClinicIdAndUnitIdAndName(
                clinicId,
                unitScopeService.requireSingleAllowedUnitId(user),
                normalizedName,
                pageable);
~~~

Esse desenho não permitia que o administrador enviasse unitId e não permitia
filtrar por situação.

## 4. Estratégia adotada

A implementação foi dividida em duas camadas:

1. **Backend primeiro**: a API passou a ser a autoridade de tenant, unidade,
   papel, situação e mutações.
2. **Frontend depois**: a interface passou a consumir apenas os endpoints e
   estados realmente disponibilizados pelo backend.

O frontend não decide se um usuário pode acessar outra clínica ou outra
unidade. Ele apenas:

- apresenta as unidades autorizadas;
- limita visualmente as opções de um usuário básico;
- exibe ou oculta ações de acordo com a sessão;
- envia o request;
- trata o resultado retornado pelo backend.

O fluxo final é:

~~~text
Usuário autenticado
        |
        v
Patient / PatientsPage
        |
        v
RTK Query: GET /patient/list
        |
        v
PatientController
        |
        v
PatientService
  - deriva usuário, clínica e papel
  - resolve a unidade efetiva
  - valida status
        |
        v
PatientRepository
  - filtra antes do mapeamento
  - aplica distinct
  - preserva paginação
        |
        v
PatientMapper
  - converte active em ATIVO/INATIVO
        |
        v
ConfigurableDataTable
  - renderiza colunas definidas pela feature
~~~

## 5. Changes OpenSpec utilizadas

### 5.1 Change do backend

Artefatos:

- proposal.md: justificativa, escopo, impacto e dependência do frontend;
- design.md: decisões sobre active, escopo server-side, edição e inativação;
- specs/patients/spec.md: contrato de listagem, detalhe, edição, situação e
  ausência de exclusão física;
- tasks.md: migration, queries, endpoints, testes e coordenação com o
  frontend.

### 5.2 Change do frontend

Artefatos:

- proposal.md: padronização visual e dependência da API irmã;
- design.md: desenho de ConfigurableDataTable, campos e filtros;
- specs/catalog-listing-standardization/spec.md: comportamento comum das
  tabelas;
- specs/legacy-patient-management/spec.md: evolução da tela legada de
  pacientes;
- tasks.md: implementação do componente, migração das features e validação.

As duas changes foram validadas com --strict e finalizaram com **17 de 17
tarefas concluídas**.

## 6. Implementação do backend

### 6.1 Migration da situação do paciente

#### Antes

A tabela PATIENT não possuía uma coluna de situação. O modelo Java também não
possuía o campo active.

#### Depois

Foi criada a migration
**src/main/resources/db/migration/V016__add_patient_active.sql**:

~~~sql
ALTER TABLE PATIENT
    ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX idx_patient_clinic_active ON PATIENT (clinic_id, active);
~~~

Decisões:

- registros antigos recebem TRUE automaticamente;
- novos pacientes também começam ativos;
- nenhum paciente ou vínculo é removido;
- o índice ajuda as consultas por clínica e situação;
- a situação armazenada é booleana para simplificar persistência;
- a situação exposta pela API continua sendo textual para o consumidor.

### 6.2 Entidade Patient

#### Antes

~~~java
@Column(nullable = false)
private String name;

@CreationTimestamp
@Column(name = "created_at", nullable = false, updatable = false)
private LocalDateTime createdAt;
~~~

#### Depois

~~~java
@Column(nullable = false)
private String name;

@Column(nullable = false)
private boolean active = true;

@CreationTimestamp
@Column(name = "created_at", nullable = false, updatable = false)
private LocalDateTime createdAt;
~~~

O valor padrão no Java funciona junto com o default da migration. O mapper
ignora esse campo no cadastro para impedir que o cliente escolha a situação
inicial:

~~~java
@Mapping(target = "active", ignore = true)
Patient toEntity(PatientRequestDTO dto);
~~~

A situação inicial é, portanto, uma decisão do domínio, não do payload do
cliente.

Arquivo:
[Patient.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/model/patient/Patient.java)

### 6.3 DTOs novos e resposta atualizada

Foram adicionados dois DTOs de entrada.

#### PatientUpdateDTO

~~~java
public record PatientUpdateDTO(
        @NotBlank @Size(max = 255) String name,
        @NotEmpty List<@NotNull UUID> unitIds
) {
}
~~~

Esse DTO permite somente:

- nome;
- lista não vazia de unidades;
- UUIDs não nulos;
- nome não vazio;
- nome limitado a 255 caracteres.

Ele não recebe clinicId, code, createdAt ou active. Esses campos não podem ser
alterados por uma edição administrativa comum.

#### PatientStatusRequestDTO

~~~java
public record PatientStatusRequestDTO(@NotNull Boolean active) {
}
~~~

O endpoint de situação recebe apenas o booleano desejado. O cliente não envia
status textual para evitar ambiguidades de normalização.

#### PatientResponseDTO

~~~java
public record PatientResponseDTO(
        UUID id,
        Long code,
        String name,
        UUID clinicId,
        List<UUID> unitIds,
        LocalDateTime createdAt,
        String status,
        PrincipalServiceResponse principalService
) {
}
~~~

O campo status agora retorna:

- ATIVO quando active é true;
- INATIVO quando active é false.

EM_ATENDIMENTO não faz parte do contrato. Esse estado pertence ao ciclo de
vida de um agendamento e não é inferido do último atendimento do paciente.

Arquivos:

- [PatientUpdateDTO.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/patient/PatientUpdateDTO.java)
- [PatientStatusRequestDTO.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/patient/PatientStatusRequestDTO.java)
- [PatientResponseDTO.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/patient/PatientResponseDTO.java)

### 6.4 Mapper: situação derivada da entidade

#### Antes

O mapper recebia um parâmetro de status, mas o fluxo de listagem não fornecia
uma fonte confiável. Consequentemente, o DTO podia sair com status nulo:

~~~java
return new PatientResponseDTO(
        entity.getId(),
        entity.getCode(),
        entity.getName(),
        clinicId,
        unitIds(entity),
        entity.getCreatedAt(),
        status,
        principalService
);
~~~

#### Depois

O mapper utiliza o campo persistido:

~~~java
String resolvedStatus = status != null
        ? status
        : (entity.isActive() ? "ATIVO" : "INATIVO");

return new PatientResponseDTO(
        entity.getId(),
        entity.getCode(),
        entity.getName(),
        clinicId,
        unitIds(entity),
        entity.getCreatedAt(),
        resolvedStatus,
        principalService
);
~~~

O overload que recebe status continua disponível para casos em que exista uma
fonte externa confiável, mas o comportamento padrão não deixa mais a situação
nula.

Também foi preservada a ordenação determinística de unitIds:

~~~java
return entity.getUnits().stream()
        .map(ClinicUnit::getId)
        .sorted()
        .toList();
~~~

Arquivo:
[PatientMapper.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/mapper/PatientMapper.java)

### 6.5 Repository: filtro server-side e paginação correta

#### Antes

Existiam duas consultas separadas:

~~~java
Page<Patient> findPageByClinicIdAndName(
        UUID clinicId,
        String name,
        Pageable pageable);

Page<Patient> findPageByClinicIdAndUnitIdAndName(
        UUID clinicId,
        UUID unitId,
        String name,
        Pageable pageable);
~~~

Esse modelo não suportava situação e não oferecia unitId explícito para
administradores.

#### Depois

Foi consolidada uma consulta parametrizada:

~~~java
@Query(
        value = """
                select distinct p
                from Patient p
                left join p.units unit
                where p.clinic.id = :clinicId
                  and (:unitId is null or unit.id = :unitId)
                  and (:active is null or p.active = :active)
                  and (
                     cast(:name as string) is null
                    or lower(p.name) like lower(
                        concat('%', cast(:name as text), '%'))
                  )
                """,
        countQuery = """
                select count(distinct p.id)
                from Patient p
                left join p.units unit
                where p.clinic.id = :clinicId
                  and (:unitId is null or unit.id = :unitId)
                  and (:active is null or p.active = :active)
                  and (
                     cast(:name as string) is null
                    or lower(p.name) like lower(
                        concat('%', cast(:name as text), '%'))
                  )
                """)
Page<Patient> findPageByClinicIdAndFilters(
        @Param("clinicId") UUID clinicId,
        @Param("unitId") UUID unitId,
        @Param("active") Boolean active,
        @Param("name") String name,
        Pageable pageable);
~~~

Detalhes importantes:

1. p.clinic.id = clinicId é sempre aplicado.
2. unitId é opcional para administradores, mas já chega resolvido para
   usuários básicos.
3. active é nullable; quando nulo, a listagem traz ativos e inativos.
4. o nome é filtrado sem diferenciar maiúsculas e minúsculas.
5. select distinct p impede duplicidade quando o paciente possui vários
   vínculos de unidade.
6. count(distinct p.id) preserva o total correto para a paginação.
7. o filtro acontece no banco antes do mapeamento e não depois de carregar uma
   página incompleta na aplicação.

Também foram adicionadas consultas para detalhe com unidades carregadas:

~~~java
@Query("""
        select distinct p
        from Patient p
        left join fetch p.units
        where p.id = :id
          and p.clinic.id = :clinicId
        """)
Optional<Patient> findByIdAndClinicIdWithUnits(
        @Param("id") UUID id,
        @Param("clinicId") UUID clinicId);

@Query("""
        select distinct p
        from Patient p
        join fetch p.units unit
        where p.id = :id
          and p.clinic.id = :clinicId
          and unit.id = :unitId
        """)
Optional<Patient> findByIdAndClinicIdAndUnitIdWithUnits(
        @Param("id") UUID id,
        @Param("clinicId") UUID clinicId,
        @Param("unitId") UUID unitId);
~~~

O primeiro método atende administradores. O segundo exige que o paciente
possua vínculo com a unidade do usuário básico.

Arquivo:
[PatientRepository.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/repository/PatientRepository.java)

### 6.6 Service: resolução de escopo, filtros e mutações

#### Nova assinatura da listagem

O contrato de service passou de:

~~~java
PageResponseDTO<PatientResponseDTO> findAllPatient(
        Pageable pageable,
        String name,
        Authentication authentication);
~~~

Para:

~~~java
PageResponseDTO<PatientResponseDTO> findAllPatient(
        Pageable pageable,
        String name,
        UUID unitId,
        String status,
        Authentication authentication);
~~~

#### Listagem atual

~~~java
@Transactional(readOnly = true)
public PageResponseDTO<PatientResponseDTO> findAllPatient(
        Pageable pageable,
        String name,
        UUID requestedUnitId,
        String status,
        Authentication authentication) {
    User user = authenticatedUser(authentication);
    UUID clinicId = authenticatedClinicId(user);
    String normalizedName = normalizeNameFilter(name);
    Boolean active = normalizeStatus(status);
    UUID unitId = resolveListUnitId(user, requestedUnitId);

    Page<Patient> patientPage =
            patientRepository.findPageByClinicIdAndFilters(
                    clinicId,
                    unitId,
                    active,
                    normalizedName,
                    pageable);

    return PageResponseDTO.from(patientPage.map(patientMapper::toDto));
}
~~~

O service resolve primeiro a identidade e o escopo, e só depois consulta o
repository. A ordem é importante: a query não recebe uma clínica ou unidade
derivada do request sem validação.

#### Resolução da unidade por papel

~~~java
private UUID resolveListUnitId(User user, UUID requestedUnitId) {
    if (unitScopeService.isAdmin(user)) {
        if (requestedUnitId != null) {
            unitRepository.findByIdAndClinicId(
                    requestedUnitId,
                    user.getClinic().getId()
            ).orElseThrow(DomainException::tenantResourceNotFound);
        }
        return requestedUnitId;
    }

    UUID allowedUnitId =
            unitScopeService.requireSingleAllowedUnitId(user);

    if (requestedUnitId != null
            && !requestedUnitId.equals(allowedUnitId)) {
        throw DomainException.tenantResourceNotFound();
    }

    return allowedUnitId;
}
~~~

Comportamento:

| Papel | Sem unitId | Com unitId próprio | Com unitId divergente |
| --- | --- | --- | --- |
| ADMIN | Consulta a própria clínica | Filtra a unidade se ela pertencer à clínica | TENANT_RESOURCE_NOT_FOUND se for de outra clínica |
| USER/BASIC | Força a unidade associada | Consulta a unidade associada | Rejeita; não amplia o resultado |

No backend, o papel de usuário básico aparece como USER; no frontend, a sessão
usa BASIC para a mesma categoria de acesso restrito por unidade. A diferença
de nomenclatura não altera a autoridade do backend.

#### Normalização da situação

~~~java
private Boolean normalizeStatus(String status) {
    if (status == null || status.isBlank()) {
        return null;
    }

    return switch (status.trim().toUpperCase(Locale.ROOT)) {
        case "ATIVO" -> true;
        case "INATIVO" -> false;
        default -> throw new DomainException(
                "PATIENT_STATUS_INVALID",
                "A situação deve ser ATIVO ou INATIVO.",
                HttpStatus.BAD_REQUEST);
    };
}
~~~

O frontend só envia valores válidos, mas a validação real fica no backend.

#### Detalhe autorizado

~~~java
@Transactional(readOnly = true)
public PatientResponseDTO findById(
        UUID id,
        Authentication authentication) {
    User user = authenticatedUser(authentication);
    Patient patient = findReadablePatient(id, user);
    return patientMapper.toDto(patient);
}

private Patient findReadablePatient(UUID id, User user) {
    UUID clinicId = authenticatedClinicId(user);

    if (unitScopeService.isAdmin(user)) {
        return patientRepository.findByIdAndClinicIdWithUnits(id, clinicId)
                .orElseThrow(DomainException::tenantResourceNotFound);
    }

    return patientRepository
            .findByIdAndClinicIdAndUnitIdWithUnits(
                    id,
                    clinicId,
                    unitScopeService.requireSingleAllowedUnitId(user))
            .orElseThrow(DomainException::tenantResourceNotFound);
}
~~~

Um usuário sem acesso recebe recurso não encontrado no escopo autorizado. A
resposta não confirma a existência de um paciente de outra unidade ou clínica.

#### Edição administrativa

~~~java
@Transactional
public PatientResponseDTO update(
        UUID id,
        PatientUpdateDTO dto,
        Authentication authentication) {
    User principal = authenticatedUser(authentication);
    requireAdmin(principal);

    Patient patient = findAdminPatient(id, principal);
    String normalizedName = normalizePatientName(dto.name());
    LinkedHashSet<UUID> requestedUnitIds =
            requestedUnitIds(dto.unitIds());
    List<ClinicUnit> units =
            findUnits(principal, requestedUnitIds);

    patientRepository.findByName(normalizedName)
            .filter(existing -> !existing.getId().equals(id))
            .ifPresent(existing -> {
                throw new PatientAlreadyExistsException(
                        "Já existe um paciente com esse nome.");
            });

    patient.setName(normalizedName);
    patient.setUnits(new LinkedHashSet<>(units));

    return patientMapper.toDto(
            patientRepository.saveAndFlush(patient));
}
~~~

Características:

- somente ADMIN pode editar;
- a clínica vem da sessão;
- todas as unidades são carregadas pelo clinicId autenticado;
- nome vazio, lista vazia, unidade externa e duplicidade são rejeitados;
- o próprio ID é excluído da busca de duplicidade;
- id, code, createdAt, clínica e active permanecem preservados;
- a operação é transacional;
- os vínculos só são substituídos depois da validação de todos os IDs.

#### Ativação e inativação

~~~java
@Transactional
public PatientResponseDTO updateStatus(
        UUID id,
        PatientStatusRequestDTO dto,
        Authentication authentication) {
    User principal = authenticatedUser(authentication);
    requireAdmin(principal);
    Patient patient = findAdminPatient(id, principal);

    patient.setActive(dto.active());

    return patientMapper.toDto(
            patientRepository.saveAndFlush(patient));
}
~~~

A mutação atualiza apenas active. Não remove o paciente, suas unidades ou
eventuais referências históricas.

#### Autorização administrativa

~~~java
private void requireAdmin(User user) {
    if (!unitScopeService.isAdmin(user)) {
        throw new DomainException(
                "PATIENT_FORBIDDEN",
                "Somente administradores podem editar pacientes.",
                HttpStatus.FORBIDDEN);
    }
}
~~~

Arquivo:
[PatientService.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/PatientService.java)

### 6.7 Controller e contrato HTTP

O controller atual ficou com cinco operações:

~~~java
@GetMapping("/list")
@PreAuthorize("hasAnyRole('ADMIN', 'USER')")
public ResponseEntity<PageResponseDTO<PatientResponseDTO>> findAllPatient(
        @PageableDefault(
                size = 5,
                sort = "code",
                direction = Sort.Direction.ASC)
        Pageable pageable,
        @RequestParam(required = false) String name,
        @RequestParam(required = false) UUID unitId,
        @RequestParam(required = false) String status,
        Authentication authentication) {
    return ResponseEntity.ok(
            patientService.findAllPatient(
                    pageable,
                    name,
                    unitId,
                    status,
                    authentication));
}

@GetMapping("/{id}")
@PreAuthorize("hasAnyRole('ADMIN', 'USER')")
public ResponseEntity<PatientResponseDTO> findById(
        @PathVariable UUID id,
        Authentication authentication) {
    return ResponseEntity.ok(
            patientService.findById(id, authentication));
}

@PostMapping("/save")
@PreAuthorize("hasAnyRole('ADMIN', 'USER')")
public ResponseEntity<PatientResponseDTO> savePatient(
        @RequestBody @Valid PatientRequestDTO dto,
        Authentication authentication) {
    return ResponseEntity.status(HttpStatus.CREATED)
            .body(patientService.save(dto, authentication));
}

@PatchMapping("/{id}")
@PreAuthorize("hasRole('ADMIN')")
public ResponseEntity<PatientResponseDTO> update(
        @PathVariable UUID id,
        @RequestBody @Valid PatientUpdateDTO dto,
        Authentication authentication) {
    return ResponseEntity.ok(
            patientService.update(id, dto, authentication));
}

@PatchMapping("/{id}/status")
@PreAuthorize("hasRole('ADMIN')")
public ResponseEntity<PatientResponseDTO> updateStatus(
        @PathVariable UUID id,
        @RequestBody @Valid PatientStatusRequestDTO dto,
        Authentication authentication) {
    return ResponseEntity.ok(
            patientService.updateStatus(id, dto, authentication));
}
~~~

Tabela do contrato:

| Método | Endpoint | Autorização | Payload | Resultado |
| --- | --- | --- | --- | --- |
| GET | /patient/list?page&size&name&unitId&status | ADMIN, USER | Query params opcionais | Página com content, page, size, totalElements, totalPages, last |
| GET | /patient/{id} | ADMIN, USER | Nenhum | Detalhe autorizado do paciente |
| POST | /patient/save | ADMIN, USER | Payload legado com name e unitIds | 201 Created |
| PATCH | /patient/{id} | ADMIN | name e unitIds | Paciente atualizado |
| PATCH | /patient/{id}/status | ADMIN | active | Paciente com status atualizado |
| DELETE | /patient/{id} | Não existe | — | Rejeitado por método não permitido |

Exemplo de listagem:

~~~text
GET /patient/list?page=0&size=5&name=ana&unitId=<uuid>&status=ATIVO
~~~

Exemplo de edição:

~~~json
{
  "name": "Paciente atualizado",
  "unitIds": ["<uuid-da-unidade>"]
}
~~~

Exemplo de situação:

~~~json
{
  "active": false
}
~~~

Arquivo:
[PatientController.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/patient/PatientController.java)

### 6.8 Erros estruturados

Os principais códigos tratados no backend e traduzidos no frontend são:

| Código | HTTP esperado | Quando ocorre |
| --- | --- | --- |
| VALIDATION_ERROR | 400 | Nome vazio, unidades ausentes ou payload inválido |
| PATIENT_STATUS_INVALID | 400 | Status diferente de ATIVO ou INATIVO |
| CLINIC_ACCESS_DENIED | 403 | clinicId legado de outra clínica no cadastro |
| UNIT_ACCESS_DENIED | 403 | Usuário básico tenta cadastrar em unidade não associada |
| PATIENT_FORBIDDEN | 403 | Usuário não administrador tenta editar ou mudar situação |
| TENANT_RESOURCE_NOT_FOUND | 404 | Paciente ou unidade fora do escopo |
| PATIENT_ALREADY_EXISTS | 409 | Nome duplicado pela regra legada |

O frontend não interpreta 404 como paciente inexistente globalmente; ele exibe
uma mensagem de recurso indisponível no escopo autorizado.

### 6.9 Testes de integração adicionados ou ajustados

Foi criado:

[PatientCrudControllerIntegrationTest.java](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/patient/PatientCrudControllerIntegrationTest.java)

A suíte cobre:

1. detalhe por administrador;
2. detalhe por usuário da unidade autorizada;
3. bloqueio de detalhe fora da unidade;
4. bloqueio de detalhe entre clínicas;
5. detalhe anônimo;
6. edição válida;
7. preservação de id, code e createdAt;
8. edição duplicada;
9. unidade estrangeira;
10. usuário básico tentando editar;
11. payload inválido;
12. inativação;
13. consulta de inativo;
14. filtro status=INATIVO;
15. usuário básico tentando alterar situação;
16. administrador de outra clínica;
17. reativação;
18. rejeição de DELETE;
19. permanência física do registro.

O teste existente de escopo básico também foi atualizado. Antes ele esperava
que um unitId divergente fosse ignorado. Após o contrato server-side, o teste
passou a verificar:

~~~java
mockMvc.perform(get("/patient/list")
                .header("Authorization", bearerToken(basicToken)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content", hasSize(1)))
        .andExpect(jsonPath("$.content[0].id")
                .value(branchPatient.getId().toString()));

mockMvc.perform(get("/patient/list")
                .header("Authorization", bearerToken(basicToken))
                .param("unitId", registration.unitId().toString()))
        .andExpect(status().isNotFound());
~~~

Esse ajuste registra explicitamente que a unidade divergente não pode ampliar
o resultado.

### 6.10 Documentação e Postman do backend

Foram atualizados:

- docs/API_CADASTROS.md;
- docs/GUIA_DEPLOY_E_INTEGRACAO_FRONTEND.md;
- README do controller;
- README do service;
- README do repository;
- README dos DTOs;
- README da entidade de paciente;
- postman/README_PATIENTS_CRUD.md;
- postman/patients-crud.postman_collection.json.

A coleção Postman documenta:

- baseUrl;
- token;
- patientId;
- unitId;
- listagem;
- detalhe;
- edição;
- ativação/inativação;
- diferença entre administrador e usuário básico;
- ausência de exclusão física.

## 7. Implementação do frontend

### 7.1 Componente compartilhado ConfigurableDataTable

Arquivo novo:
[data-table.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/components/data-table.tsx)

O componente foi criado para ser visual e genérico. Ele não importa:

- tipos de paciente;
- tipos de pacote;
- RTK Query;
- endpoints;
- tenant;
- papel;
- autorização;
- regras de negócio.

#### API tipada do componente

~~~tsx
export interface DataTableColumn<Row> {
  id: string
  label: string
  className?: string
  headerClassName?: string
  render: (row: Row) => ReactNode
}

export interface DataTablePagination {
  page: number
  totalPages: number
  totalElements: number
  last: boolean
  entityLabel: string
  disabled?: boolean
  onPageChange: (page: number) => void
}

export interface ConfigurableDataTableProps<Row> {
  rows: Row[]
  columns: DataTableColumn<Row>[]
  rowKey: (row: Row) => string
  ariaLabel: string
  emptyTitle: string
  emptyDescription?: string
  selectedId?: string | null
  isLoading?: boolean
  isFetching?: boolean
  loadingRowCount?: number
  updatingMessage?: string
  className?: string
  rowClassName?: string
  onRowSelect?: (row: Row, trigger?: HTMLElement) => void
  getRowLabel?: (row: Row) => string
  pagination?: DataTablePagination
}
~~~

O domínio fornece:

- quais colunas existem;
- o texto de cada label;
- o renderizador de cada célula;
- a chave estável da linha;
- as ações;
- a paginação normalizada;
- o rótulo da entidade;
- callbacks de seleção.

O componente fornece:

- tabela semântica;
- cabeçalho configurável;
- estado de carregamento;
- estado vazio;
- estado de atualização;
- seleção visual;
- navegação de linha por teclado;
- overflow horizontal local;
- paginação acessível;
- anúncios para leitores de tela.

#### Renderização de carregamento e vazio

~~~tsx
{isLoading ? (
  <LoadingRows
    columnCount={columns.length}
    rowCount={loadingRowCount}
  />
) : null}

{!isLoading && rows.length === 0 ? (
  <TableRow>
    <TableCell colSpan={columns.length} className="h-40 text-center">
      <p className="font-semibold">{emptyTitle}</p>
      {emptyDescription ? (
        <p className="text-muted-foreground text-sm">
          {emptyDescription}
        </p>
      ) : null}
    </TableCell>
  </TableRow>
) : null}
~~~

O teste garante que loading não é interpretado como lista vazia.

#### Renderização das colunas e seleção

~~~tsx
{columns.map((column) => (
  <TableHead
    key={column.id}
    className={cn("text-white", column.headerClassName)}
  >
    {column.label}
  </TableHead>
))}
~~~

Cada linha utiliza rowKey, aria-selected, data-state e getRowLabel. Quando a
feature fornece onRowSelect, a linha recebe tabIndex=0.

~~~tsx
function handleRowKeyDown(
  event: KeyboardEvent<HTMLTableRowElement>,
  row: Row,
) {
  if (!onRowSelect || event.target !== event.currentTarget) return

  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault()
    onRowSelect(row, event.currentTarget)
  }
}
~~~

Os botões das células podem interromper a propagação do clique e enviar o
próprio elemento como trigger. Isso permite que a página restaure o foco ao
fechar um detalhe ou formulário.

#### Paginação

O componente recebe o contrato comum:

~~~tsx
pagination={{
  page: response?.page ?? pageIndex,
  totalPages: response?.totalPages ?? 0,
  totalElements: response?.totalElements ?? 0,
  last: response?.last ?? true,
  disabled: query.isFetching,
  entityLabel: "paciente(s)",
  onPageChange: (nextPage) => setPageIndex(Math.max(nextPage, 0)),
}}
~~~

O componente:

- mostra Total de N paciente(s) ou Total de N pacote(s);
- mostra Página X de Y;
- desabilita primeira/anterior na primeira página;
- desabilita próxima/última na última página;
- desabilita todos os controles durante nova consulta;
- normaliza pelo menos uma página visual para uma resposta vazia.

#### Responsabilidade que ficou fora do componente

Os filtros não foram colocados dentro da tabela genérica. Pacientes e pacotes
possuem contratos diferentes:

- pacientes: Nome, Unidade, Situação;
- pacotes: Nome, Unidade, Serviço, Situação, Sessões.

Manter os filtros nas features evita um componente monolítico e deixa cada
domínio responsável pelo seu request.

O componente visual legado DataTableCard foi mantido por compatibilidade. As
duas features desta change usam ConfigurableDataTable.

### 7.2 Migração da grade de pacotes

#### Antes

A grade tinha toda a estrutura dentro de
src/features/packages/components/package-table.tsx, incluindo:

- TableHeader;
- TableBody;
- LoadingRows;
- estado vazio;
- seleção da linha;
- tratamento de Enter/espaço;
- paginação em componente separado;
- cabeçalho Pacote.

O cabeçalho anterior começava assim:

~~~tsx
<TableHead className="min-w-[220px] text-white">
  Pacote
</TableHead>
~~~

#### Depois

O componente passou a declarar apenas a configuração de domínio:

~~~tsx
const columns: DataTableColumn<ServicePackage>[] = [
  {
    id: "name",
    label: "Nome",
    className: "font-medium",
    headerClassName: "min-w-[220px]",
    render: (item) => item.name,
  },
  {
    id: "service",
    label: "Serviço",
    headerClassName: "min-w-[170px]",
    render: (item) => item.serviceName,
  },
  {
    id: "unit",
    label: "Unidade",
    headerClassName: "min-w-[150px]",
    render: (item) => item.unitName,
  },
  {
    id: "sessions",
    label: "Sessões",
    render: (item) => item.totalSessions,
  },
  {
    id: "frequency",
    label: "Frequência",
    render: (item) => item.weeklyFrequency + " por semana",
  },
  {
    id: "value",
    label: "Valor",
    render: (item) => "R$ " + item.totalPrice,
  },
  {
    id: "status",
    label: "Situação",
    render: (item) => (
      <Badge variant={item.active ? "default" : "outline"}>
        {item.active ? "Ativo" : "Inativo"}
      </Badge>
    ),
  },
  {
    id: "actions",
    label: "Ações",
    headerClassName: "min-w-[190px]",
    render: (item) => (
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline">
          Detalhes
        </Button>
        <Button type="button" size="sm" variant="outline">
          Editar
        </Button>
        <Button type="button" size="sm" variant="outline">
          {item.active ? "Desativar" : "Ativar"}
        </Button>
      </div>
    ),
  },
]

return (
  <ConfigurableDataTable
    ariaLabel="Lista de pacotes"
    rows={items}
    columns={columns}
    rowKey={(item) => item.id}
    selectedId={selectedId}
    isLoading={isLoading}
    isFetching={isFetching}
    updatingMessage="Atualizando lista de pacotes..."
    emptyTitle="Nenhum pacote encontrado"
    emptyDescription="Ajuste os filtros ou cadastre um novo pacote."
    getRowLabel={(item) => item.name}
    onRowSelect={onSelect}
    pagination={pagination}
  />
)
~~~

As ações continuam conectadas aos callbacks existentes. O trecho acima mostra
a estrutura; o arquivo atual contém os stopPropagation, callbacks e estados de
loading completos.

#### Pacotes hoje

| Área | Contrato atual |
| --- | --- |
| Filtros | Nome, Unidade, Serviço, Situação, Sessões |
| Colunas | Nome, Serviço, Unidade, Sessões, Frequência, Valor, Situação, Ações |
| Endpoint | GET /api/service-packages permanece igual |
| Mutations | Detalhe, edição e ativação/desativação permanecem iguais |
| Paginação | Usa DataTablePagination com entityLabel pacote(s) |
| Permissão | Gestão continua restrita a ADMIN |

O arquivo específico
src/features/packages/components/package-pagination.tsx foi removido porque
a paginação passou a ser fornecida pelo componente comum.

Arquivos:

- [package-table.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/packages/components/package-table.tsx)
- [packages-page.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/packages/pages/packages-page.tsx)
- [package-table-filter.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/packages/components/package-table-filter.tsx)

### 7.3 Tipos do frontend para pacientes

#### Antes

~~~typescript
export type PatientStatus =
  | "ATIVO"
  | "INATIVO"
  | "EM_ATENDIMENTO"

export interface PatientListQuery {
  page: number
  size: number
  name?: string
  status?: PatientStatus
  serviceId?: string
}

export interface PatientFilters {
  name: string
  status?: PatientStatus
  serviceId?: string
}
~~~

#### Depois

~~~typescript
export type PatientStatus = "ATIVO" | "INATIVO"

export interface PatientListQuery {
  page: number
  size: number
  name?: string
  unitId?: string
  status?: PatientStatus
}

export interface PatientFilters {
  name: string
  unitId?: string
  status?: PatientStatus
}

export interface PatientUnitOption {
  id: string
  name: string
}

export interface UpdatePatientInput {
  name: string
  unitIds: string[]
}
~~~

As propriedades da tabela também foram atualizadas:

~~~typescript
export interface PatientTableProps {
  patients: PatientListItem[]
  unitNames: ReadonlyMap<string, string>
  selectedId?: string | null
  isLoading?: boolean
  isFetching?: boolean
  statusUpdating?: boolean
  canManage?: boolean
  onEdit: (patient: PatientListItem, trigger: HTMLElement) => void
  onToggleStatus: (patient: PatientListItem) => void
  onSelect: (
    patient: PatientListItem,
    trigger?: HTMLElement,
  ) => void
}
~~~

O tipo PatientListItem mantém code, createdAt, unitIds e status, pois esses
dados ainda são necessários para detalhe, filtros e manutenção. O fato de não
aparecerem todos na grade não significa que foram removidos do contrato.

Arquivo:
[patient.ts](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/@types/patient.ts)

### 7.4 Adaptador RTK Query

#### Antes

O request antigo ainda carregava um filtro que não pertencia ao contrato:

~~~typescript
query: ({ page, size, name, status, serviceId }) => ({
  url: "/patient/list",
  params: {
    page,
    size,
    name: name || undefined,
    status: status || undefined,
    serviceId: serviceId || undefined,
  },
})
~~~

#### Depois

~~~typescript
getPatientPage: builder.query<
  PatientListResponse,
  PatientListQuery
>({
  query: ({ page, size, name, unitId, status }) => ({
    url: "/patient/list",
    params: {
      page,
      size,
      name: name || undefined,
      unitId: unitId || undefined,
      status: status || undefined,
    },
  }),
  transformResponse: (value, _meta, arg) =>
    normalizePatientPage(value, {
      page: arg.page,
      size: arg.size,
    }),
  providesTags: (result) =>
    result
      ? [
          { type: "PatientCatalog" as const, id: "LIST" },
          ...result.content.map((patient) => ({
            type: "PatientCatalog" as const,
            id: patient.id,
          })),
        ]
      : [{ type: "PatientCatalog" as const, id: "LIST" }],
})
~~~

Foram adicionados os endpoints:

~~~typescript
getPatient: builder.query<PatientListItem, string>({
  query: (id) => ({
    url: "/patient/" + id,
  }),
  providesTags: (_result, _error, id) => [
    { type: "PatientCatalog" as const, id },
  ],
}),

updatePatient: builder.mutation<
  PatientListItem,
  { id: string; data: UpdatePatientInput }
>({
  query: ({ id, data }) => ({
    url: "/patient/" + id,
    method: "PATCH",
    data,
  }),
  invalidatesTags: (_result, _error, { id }) => [
    { type: "PatientCatalog" as const, id: "LIST" },
    { type: "PatientCatalog" as const, id },
  ],
}),

updatePatientStatus: builder.mutation<
  PatientListItem,
  { id: string; active: boolean }
>({
  query: ({ id, active }) => ({
    url: "/patient/" + id + "/status",
    method: "PATCH",
    data: { active },
  }),
  invalidatesTags: (_result, _error, { id }) => [
    { type: "PatientCatalog" as const, id: "LIST" },
    { type: "PatientCatalog" as const, id },
  ],
}),
~~~

O cadastro existente permanece em POST /patient/save e continua invalidando a
tag da lista.

Arquivo:
[patients.ts](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/patients/api/patients.ts)

### 7.5 Filtros de pacientes

#### Antes

O filtro era baseado em nome e serviço, com tipos ligados a serviceId e
PatientServiceOption.

#### Depois

O filtro tem três campos:

1. Nome;
2. Unidade;
3. Situação.

O submit transforma o valor visual Todas em parâmetro ausente:

~~~tsx
function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  onApply({
    name: draft.name.trim(),
    unitId: draft.unitId === ALL
      ? undefined
      : draft.unitId,
    status: draft.status === ALL
      ? undefined
      : draft.status,
  })
}
~~~

As opções de situação são somente:

~~~tsx
<option value={ALL}>Todas as situações</option>
<option value="ATIVO">Ativo</option>
<option value="INATIVO">Inativo</option>
~~~

Para unidade:

- ADMIN recebe as unidades do catálogo autorizado;
- BASIC recebe apenas a activeUnitId da sessão;
- durante o carregamento, o select fica desabilitado;
- se o catálogo falhar, a tela informa que os nomes podem ficar
  indisponíveis;
- a restrição visual não substitui a validação do backend.

Arquivo:
[patient-table-filter.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/patients/components/patient-table-filter.tsx)

### 7.6 Grade de pacientes

#### Antes

A grade era construída manualmente e delegava a linha para
patient-table-rows.tsx. Os cabeçalhos continham serviço principal, status
genérico, código e data.

#### Depois

A grade declara quatro colunas:

~~~tsx
const columns: DataTableColumn<PatientListItem>[] = [
  {
    id: "name",
    label: "Nome",
    render: (patient) => (
      <div className="flex items-center gap-3">
        <span aria-hidden="true">
          {initials(patient.name)}
        </span>
        <span className="font-semibold">{patient.name}</span>
      </div>
    ),
  },
  {
    id: "unit",
    label: "Unidade",
    render: (patient) =>
      unitsLabel(patient.unitIds, unitNames),
  },
  {
    id: "status",
    label: "Situação",
    render: (patient) => (
      <PatientStatusBadge status={patient.status} />
    ),
  },
  {
    id: "actions",
    label: "Ações",
    render: (patient) => (
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          aria-label={"Detalhes de " + patient.name}
          onClick={(event) => {
            event.stopPropagation()
            onSelect(patient, event.currentTarget)
          }}
        >
          Detalhes
        </Button>
        {canManage ? (
          <>
            <Button
              type="button"
              aria-label={"Editar " + patient.name}
              onClick={(event) => {
                event.stopPropagation()
                onEdit(patient, event.currentTarget)
              }}
            >
              Editar
            </Button>
            <Button
              type="button"
              disabled={statusUpdating}
              onClick={(event) => {
                event.stopPropagation()
                onToggleStatus(patient)
              }}
            >
              {patient.status === "ATIVO" ? "Inativar" : "Ativar"}
            </Button>
          </>
        ) : null}
      </div>
    ),
  },
]
~~~

Os campos ausentes no escopo da grade foram deliberadamente removidos:

- Serviço;
- Frequência;
- Sessões;
- Valor;
- Código;
- Data de cadastro.

Código e data continuam no detalhe.

O nome da unidade é resolvido sem buscar uma unidade fora do escopo:

~~~tsx
function unitsLabel(
  unitIds: string[],
  unitNames: ReadonlyMap<string, string>,
) {
  const names = unitIds
    .map((unitId) => unitNames.get(unitId))
    .filter((name): name is string => Boolean(name))

  return names.length ? names.join(", ") : "—"
}
~~~

Arquivo:
[patient-table.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/patients/components/patient-table.tsx)

### 7.7 Badge de situação

#### Antes

O tipo permitia EM_ATENDIMENTO e o componente tinha uma representação de
estado que não vinha de uma coluna persistida da API.

#### Depois

~~~tsx
export function PatientStatusBadge({
  status,
}: {
  status?: PatientStatus | null
}) {
  switch (status) {
    case "ATIVO":
      return (
        <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800">
          <CircleCheck aria-hidden="true" />
          Ativo
        </Badge>
      )
    case "INATIVO":
      return (
        <Badge className="border-slate-300 bg-slate-700 text-white">
          <CirclePause aria-hidden="true" />
          Inativo
        </Badge>
      )
    default:
      return <span className="text-muted-foreground">—</span>
  }
}
~~~

Arquivo:
[patients-status-badge.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/patients/components/patients-status-badge.tsx)

### 7.8 Página de pacientes

A página passou a orquestrar cinco consultas/operações:

~~~tsx
const sessionQuery = useGetAppointmentSessionQuery()
const unitsQuery = useGetUnitsQuery()
const patientsQuery = useGetPatientPageQuery({
  page: pageIndex,
  size: PAGE_SIZE,
  name: filters.name || undefined,
  unitId: filters.unitId,
  status: filters.status,
})
const detailQuery = useGetPatientQuery(selectedId || "", {
  skip: !selectedId,
})
const [updatePatient, updatePatientState] =
  useUpdatePatientMutation()
const [updatePatientStatus, updatePatientStatusState] =
  useUpdatePatientStatusMutation()
~~~

O catálogo de unidades é usado de duas maneiras:

~~~tsx
const filterUnits = useMemo(
  () =>
    isAdmin
      ? units
      : sessionQuery.data?.activeUnitId
        ? units.filter(
            (unit) =>
              unit.id === sessionQuery.data?.activeUnitId,
          )
        : [],
  [isAdmin, sessionQuery.data?.activeUnitId, units],
)

const unitNames = useMemo(
  () => new Map(units.map((unit) => [unit.id, unit.name])),
  [units],
)
~~~

Fluxo de filtros:

~~~tsx
function applyFilters(nextFilters: PatientFilters) {
  setFilters(nextFilters)
  setPageIndex(0)
  setSelectedId(null)
  setDetailOpen(false)
}

function clearFilters() {
  setFilters(emptyFilters)
  setPageIndex(0)
  setSelectedId(null)
  setDetailOpen(false)
}
~~~

Aplicar ou limpar filtros:

- altera os critérios;
- retorna à página zero;
- limpa a seleção incompatível;
- fecha o detalhe aberto;
- permite que o RTK Query refaça a consulta com os parâmetros novos.

Fluxo de situação:

~~~tsx
async function toggleStatus(patient: PatientListItem) {
  try {
    const active = patient.status !== "ATIVO"
    await updatePatientStatus({
      id: patient.id,
      active,
    }).unwrap()

    toast.success(
      active
        ? "Paciente ativado."
        : "Paciente inativado.",
    )
  } catch (error) {
    toast.error(patientErrorMessage(error, "status"))
  }
}
~~~

Fluxo de edição:

~~~tsx
async function submitEdit(data: UpdatePatientInput) {
  if (!editingId) return

  try {
    await updatePatient({
      id: editingId,
      data,
    }).unwrap()

    toast.success("Paciente atualizado com sucesso.")
    handleEditOpenChange(false)
  } catch (error) {
    toast.error(patientErrorMessage(error, "update"))
  }
}
~~~

Os callbacks de sucesso fecham o modal e a invalidação de tags atualiza a lista
e o detalhe. Em caso de erro, filtros, página e dados anteriores permanecem
disponíveis.

Arquivo:
[patients-page.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/patients/pages/patients-page.tsx)

### 7.9 Detalhe de paciente

O detalhe deixou de ser apenas uma apresentação de campos legados e passou a
consumir GET /patient/{id}.

Campos exibidos:

- código com preenchimento visual;
- situação;
- data de cadastro;
- unidades vinculadas;
- ações administrativas quando a sessão é ADMIN.

O modal possui estados distintos:

- carregamento com skeleton;
- erro com alerta;
- conteúdo;
- foco de retorno ao acionador.

As ações administrativas são:

~~~tsx
{canManage ? (
  <>
    <Button
      type="button"
      variant="outline"
      onClick={(event) =>
        onEdit(patient, event.currentTarget)
      }
    >
      Editar paciente
    </Button>
    <Button
      type="button"
      variant="outline"
      disabled={statusUpdating}
      onClick={() => onToggleStatus(patient)}
    >
      {patient.status === "ATIVO" ? "Inativar" : "Ativar"} paciente
    </Button>
  </>
) : null}
~~~

Arquivo:
[patient-detail-modal.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/patients/components/patient-detail-modal.tsx)

### 7.10 Modal de edição

Arquivo novo:
[edit-patient-modal.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/patients/components/edit-patient-modal.tsx)

O modal:

1. inicializa o formulário com o paciente selecionado;
2. permite alterar o nome;
3. permite selecionar uma ou várias unidades;
4. impede envio sem nome;
5. impede envio sem unidade;
6. mostra estado de salvamento;
7. chama a mutation somente após validação local básica;
8. deixa o backend validar tenant, duplicidade e autorização.

Trecho principal:

~~~tsx
function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const name = form.name.trim()

  if (!name) {
    setError("Nome é obrigatório.")
    return
  }

  if (form.unitIds.length === 0) {
    setError("Selecione pelo menos uma unidade.")
    return
  }

  setError(null)
  onSubmit({
    name,
    unitIds: form.unitIds,
  })
}
~~~

A validação local melhora a experiência, mas não é autorização nem regra
definitiva de negócio.

### 7.11 Tratamento de erros no frontend

O arquivo
**src/features/patients/model/patient-errors.ts** passou a reconhecer as
operações:

~~~typescript
type PatientOperation =
  | "create"
  | "list"
  | "detail"
  | "update"
  | "status"
~~~

Mapeamentos:

~~~typescript
switch (payload?.code) {
  case "PATIENT_ALREADY_EXISTS":
    return "Já existe um paciente cadastrado com esse nome."
  case "CLINIC_ACCESS_DENIED":
    return "Sua sessão não pode cadastrar paciente nesta clínica."
  case "UNIT_ACCESS_DENIED":
    return "Você só pode consultar ou cadastrar pacientes na sua unidade autorizada."
  case "TENANT_RESOURCE_NOT_FOUND":
    return "O paciente ou a unidade selecionada não está disponível para esta clínica."
  case "PATIENT_FORBIDDEN":
    return "Você não tem permissão para alterar este paciente."
  case "VALIDATION_ERROR":
    return "Revise o nome e as unidades selecionadas."
}
~~~

Há também mensagens específicas para falha de rede, listagem, detalhe, edição
e alteração de situação.

### 7.12 Arquivos removidos

Os componentes específicos abaixo deixaram de ser necessários:

| Arquivo removido | Motivo |
| --- | --- |
| src/features/packages/components/package-pagination.tsx | Substituído por DataTablePagination |
| src/features/patients/components/pagination.tsx | Substituído por DataTablePagination |
| src/features/patients/components/patient-table-rows.tsx | A linha passou a ser definida pela configuração da tabela |

O cadastro de pacientes não foi removido. O fluxo existente POST /patient/save
permanece disponível e continua invalidando a lista após sucesso.

## 8. Contrato visual consolidado

### 8.1 Pacientes

| Área | Campos/ações |
| --- | --- |
| Título da página | Pacientes |
| Filtros | Nome, Unidade, Situação |
| Grade | Nome, Unidade, Situação, Ações |
| Detalhe | Código, situação, data de cadastro, unidades |
| Ações ADMIN | Detalhes, editar, ativar/inativar |
| Ações BASIC | Detalhes; sem edição e sem alteração de situação |
| Situação | ATIVO, INATIVO |
| Exclusão | Não disponível |

### 8.2 Pacotes

| Área | Campos/ações |
| --- | --- |
| Título da página | Pacotes de serviços |
| Filtros | Nome, Unidade, Serviço, Situação, Sessões |
| Grade | Nome, Serviço, Unidade, Sessões, Frequência, Valor, Situação, Ações |
| Ações | Detalhes, editar, ativar/desativar |
| Contratos HTTP | Mantidos |
| Primeiro label | Nome |

### 8.3 O que não foi compartilhado

Não foram misturados:

- filtros de pacientes com filtros de pacotes;
- endpoints de pacientes com endpoints de pacotes;
- regras de tenant;
- permissões;
- mutations;
- modelos de domínio;
- contratos de criação;
- regras de exclusão ou inativação.

O que foi compartilhado é somente a estrutura apresentacional e a paginação.

## 9. Testes e verificação

### 9.1 Testes do componente comum

Arquivo:
[data-table.test.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/components/__tests__/data-table.test.tsx)

Casos:

- cabeçalhos definidos por configuração;
- seleção inicial;
- seleção por Enter;
- callback com a linha e trigger;
- paginação;
- loading sem estado vazio;
- atualização;
- estado vazio com descrição.

### 9.2 Testes da feature de pacientes

Arquivo:
[patients-page.integration.test.tsx](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/features/patients/__tests__/patients-page.integration.test.tsx)

Casos cobertos:

1. grade padronizada;
2. cabeçalhos corretos;
3. ausência de serviço e sessões;
4. ausência de data na grade;
5. filtros de nome, unidade e situação;
6. retorno à página zero;
7. detalhe em modal;
8. retorno de foco;
9. seleção por teclado;
10. paginação real;
11. estado vazio;
12. erro recuperável;
13. inativação;
14. reativação;
15. edição;
16. restrição de ações para BASIC;
17. restrição visual da unidade do BASIC.

### 9.3 Testes de contrato remoto

Arquivo:
[remote-endpoints.test.ts](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/src/api/__tests__/remote-endpoints.test.ts)

O teste verifica:

- query de listagem;
- page;
- size;
- name;
- unitId;
- status;
- GET /patient/{id};
- payload de PATCH /patient/{id};
- payload de PATCH /patient/{id}/status;
- invalidação/retorno das mutations.

O servidor MSW foi ampliado para:

- filtrar pacientes por nome;
- filtrar por situação;
- filtrar por unidade;
- simular paginação;
- responder detalhe;
- registrar requests de edição;
- registrar requests de situação;
- simular erros estruturados;
- preservar o cenário de cadastro.

### 9.4 Testes do backend

Comandos executados:

~~~bash
./mvnw -Dspring-boot.build-info.skip=true \
  -Dtest=PatientListingControllerIntegrationTest,\
PatientRegistrationControllerIntegrationTest test

./mvnw -Dspring-boot.build-info.skip=true \
  -Dtest=PatientCrudControllerIntegrationTest test

./mvnw clean verify -q
~~~

Resultados:

- testes direcionados de listagem e cadastro: aprovados;
- testes de CRUD de paciente: aprovados;
- clean verify: aprovado;
- suíte completa do backend: 80 testes, 0 falhas, 0 erros;
- migration Flyway V016 aplicada no PostgreSQL de integração;
- Testcontainers/PostgreSQL executados com sucesso.

### 9.5 Verificações do frontend

~~~bash
npm run test
npm run lint
npm run build
~~~

Resultados:

- npm run test: 28 arquivos e 190 testes aprovados;
- npm run lint: aprovado;
- npm run build: aprovado;
- apenas o aviso já existente de tamanho de chunk foi emitido no build;
- git diff --check: aprovado nos dois repositórios.

### 9.6 Validação OpenSpec

~~~bash
openspec validate completar-crud-e-filtro-de-pacientes --strict
openspec validate padronizar-datatable-pacientes-pacotes --strict
~~~

Resultado:

~~~text
Change 'completar-crud-e-filtro-de-pacientes' is valid
Change 'padronizar-datatable-pacientes-pacotes' is valid
~~~

As duas changes ficaram com:

~~~text
total: 17
complete: 17
remaining: 0
state: all_done
~~~

As changes não foram arquivadas, comitadas ou enviadas para remoto.

## 10. Inventário técnico da alteração

### 10.1 Backend

#### Arquivos modificados

- docs/API_CADASTROS.md;
- docs/GUIA_DEPLOY_E_INTEGRACAO_FRONTEND.md;
- PatientController.java;
- README do controller;
- README dos DTOs;
- PatientMapper.java;
- Patient.java;
- README da entidade;
- PatientRepository.java;
- README do repository;
- PatientService.java;
- PatientServiceInt.java;
- README do service;
- BasicUnitScopeIntegrationTest.java;
- PatientListingControllerIntegrationTest.java;
- PatientRegistrationControllerIntegrationTest.java.

#### Arquivos novos

- V016__add_patient_active.sql;
- PatientStatusRequestDTO.java;
- PatientUpdateDTO.java;
- PatientCrudControllerIntegrationTest.java;
- postman/README_PATIENTS_CRUD.md;
- postman/patients-crud.postman_collection.json;
- change OpenSpec do backend.

### 10.2 Frontend

#### Arquivos modificados

- src/@types/patient.ts;
- src/api/__tests__/remote-endpoints.test.ts;
- src/components/README.md;
- src/features/packages/README.md;
- src/features/packages/components/package-table.tsx;
- src/features/packages/pages/packages-page.test.tsx;
- src/features/packages/pages/packages-page.tsx;
- src/features/patients/README.md;
- src/features/patients/__tests__/patients-page.integration.test.tsx;
- src/features/patients/api/patients.ts;
- src/features/patients/components/patient-detail-modal.tsx;
- src/features/patients/components/patient-table-filter.tsx;
- src/features/patients/components/patient-table.tsx;
- src/features/patients/components/patients-status-badge.tsx;
- src/features/patients/model/patient-errors.ts;
- src/features/patients/pages/patients-page.tsx;
- src/test/builders/patient.ts;
- src/test/server.ts.

#### Arquivos novos

- src/components/data-table.tsx;
- src/components/__tests__/data-table.test.tsx;
- src/features/patients/components/edit-patient-modal.tsx;
- change OpenSpec do frontend.

#### Arquivos removidos

- src/features/packages/components/package-pagination.tsx;
- src/features/patients/components/pagination.tsx;
- src/features/patients/components/patient-table-rows.tsx.

## 11. Decisões e motivos técnicos

### 11.1 Por que a tabela é baseada em colunas e renderizadores

Uma tabela baseada apenas em nomes de propriedades não seria suficiente para:

- situação com Badge;
- frequência calculada;
- valor formatado;
- múltiplas unidades;
- ações;
- avatar/initials;
- células com botões.

Por isso, cada coluna recebe:

- id;
- label;
- classes opcionais;
- render(row).

### 11.2 Por que o filtro ficou fora da tabela comum

Os campos e endpoints não são iguais. Colocar filtros em uma tabela genérica
exigiria:

- conhecer tipos de paciente e pacote;
- conhecer os catálogos de cada domínio;
- conhecer regras de permissão;
- criar condicionais para cada endpoint.

Isso violaria a responsabilidade do componente comum. A decisão final foi
compartilhar tabela, estados e paginação, mantendo filtros nas features.

### 11.3 Por que o filtro de unidade é server-side

Filtrar somente a página já recebida no navegador teria três problemas:

1. não produziria paginação correta;
2. poderia expor dados que deveriam ser descartados no backend;
3. permitiria que a UI fosse interpretada como autoridade de segurança.

Por isso o frontend envia unitId e o backend valida:

- existência da unidade;
- pertencimento à clínica;
- papel do usuário;
- unidade efetiva do usuário básico.

### 11.4 Por que active é booleano e status é textual

No banco, active é simples de indexar, persistir e alterar. Na API, ATIVO e
INATIVO são mais legíveis para o frontend e para os consumidores HTTP. O mapper
mantém essa separação.

### 11.5 Por que não existe DELETE

Pacientes podem ser referenciados por histórico de atendimento. Excluir
fisicamente poderia quebrar:

- agendamentos;
- histórico;
- vínculos de unidade;
- relatórios futuros.

A operação reversível de manutenção é a inativação.

## 12. Checklist de manutenção futura

Ao evoluir essa implementação:

- não transformar ConfigurableDataTable em componente conhecedor de domínio;
- não implementar autorização somente no frontend;
- não reintroduzir EM_ATENDIMENTO como status de paciente;
- não remover a validação server-side de clínica/unidade;
- não adicionar DELETE /patient/{id} sem uma nova decisão de produto;
- não enviar serviceId ou totalSessions para a listagem de pacientes;
- manter Nome como primeiro label das duas grades;
- manter código e data no detalhe de paciente;
- invalidar lista e detalhe após mutations;
- preservar filtros e página durante erros;
- atualizar testes, README e OpenSpec ao alterar contrato;
- executar a suíte backend e frontend antes de publicar.

## 13. Referências rápidas

### Frontend

- [Componente compartilhado](../src/components/data-table.tsx)
- [Teste do componente](../src/components/__tests__/data-table.test.tsx)
- [Tipos de pacientes](../src/@types/patient.ts)
- [API de pacientes](../src/features/patients/api/patients.ts)
- [Página de pacientes](../src/features/patients/pages/patients-page.tsx)
- [Tabela de pacientes](../src/features/patients/components/patient-table.tsx)
- [Filtro de pacientes](../src/features/patients/components/patient-table-filter.tsx)
- [Detalhe de pacientes](../src/features/patients/components/patient-detail-modal.tsx)
- [Edição de pacientes](../src/features/patients/components/edit-patient-modal.tsx)
- [Tabela de pacotes](../src/features/packages/components/package-table.tsx)

### Backend

- [Controller de pacientes](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/patient/PatientController.java)
- [Service de pacientes](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/PatientService.java)
- [Repository de pacientes](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/repository/PatientRepository.java)
- [Mapper de pacientes](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/mapper/PatientMapper.java)
- [Entidade Patient](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/model/patient/Patient.java)
- [Migration V016](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/resources/db/migration/V016__add_patient_active.sql)
- [Testes de CRUD](/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/patient/PatientCrudControllerIntegrationTest.java)

O documento é a referência explicativa da implementação. Os contratos
executáveis permanecem nas changes OpenSpec, nos testes e no código dos dois
repositórios.
