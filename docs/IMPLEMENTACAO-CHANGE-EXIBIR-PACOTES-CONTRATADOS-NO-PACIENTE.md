# Implementação da change exibir-pacotes-contratados-no-paciente

Documento técnico da implementação conjunta no frontend React/TypeScript e na API Java/Spring Boot. Data de elaboração: 30/12/2026.

O texto foi confrontado com o código e com os diffs locais dos dois repositórios. Os trechos intitulados “Antes (HEAD)” vêm do commit base de cada arquivo modificado; os intitulados “Hoje” vêm do arquivo atual no workspace. Arquivos novos não têm versão anterior. Todos os caminhos e números de linha apontam para o início do trecho no arquivo indicado; os blocos de código não têm numeração à esquerda. O código ainda consta como alteração local, portanto os números devem ser revisitados se houver edição posterior.

**Raízes usadas nos caminhos:** frontend = agendamento-smart-web/agendamentos-smart; backend = api-agendamento-smart-api/agendamento-smart-api, ambos sob 5-agendamentos-smart. Nos links do backend, o prefixo ../../api-agendamento-smart-api/agendamento-smart-api parte da raiz do frontend.

## 1. Objetivo, contrato e fluxo ponta a ponta

Antes desta change, o detalhe e a edição do paciente não exibiam o histórico de pacotes contratados. A API possuía GET /api/package-appointments/{id}, que retornava o contrato no formato de confirmação, com contractId, appointmentIds e preview original, sem os status atuais. A implementação adicionou uma leitura histórica específica por paciente e uma leitura dos atendimentos de cada contratação. Não foram criadas migrations nem operações de escrita nesta superfície.

A intenção está em openspec/changes/exibir-pacotes-contratados-no-paciente/proposal.md:3 no frontend. Os cenários da interface estão em openspec/changes/exibir-pacotes-contratados-no-paciente/specs/legacy-patient-management/spec.md:5 e os da API irmã em openspec/changes/exibir-pacotes-contratados-no-paciente/specs/package-contract-history/spec.md:7 no backend. O design frontend descreve as decisões em openspec/changes/exibir-pacotes-contratados-no-paciente/design.md:21; o design backend está no caminho homônimo do repositório da API.

**Sequência executada:**

1. A pessoa abre o detalhe ou a edição de um paciente em /paciente.
2. O frontend consulta GET /api/package-contracts com patientId, page e size=5.
3. A API valida paginação, clínica, paciente e unidades autorizadas; consulta o banco com ORDER BY createdAt DESC, id DESC e devolve metadados de página.
4. A lista mostra descrição histórica, criação, unidade, total contratado e a ação Ver atendimentos.
5. A ação consulta GET /api/package-contracts/{id}. A API revalida o escopo, lê os atendimentos vinculados, recupera a sequência original da chave persistida e projeta data, hora e status atuais.
6. O modal apresenta os atendimentos em sequência. Fechar o modal preserva a página do histórico, os campos da edição e devolve o foco ao botão acionador.

```mermaid
sequenceDiagram
    actor Pessoa
    participant Tela as Página de pacientes
    participant Cache as RTK Query
    participant API as PackageContractController
    participant Serviço as PackageContractHistoryService
    participant Banco as PostgreSQL
    Pessoa->>Tela: abre detalhe ou edição
    Tela->>Cache: patientId, page, size=5
    Cache->>API: GET /api/package-contracts
    API->>Serviço: findAll
    Serviço->>Banco: paciente, clínica, unidades e página ordenada
    Banco-->>Serviço: contratos e totais
    Serviço-->>Tela: PageResponseDTO
    Pessoa->>Tela: Ver atendimentos
    Tela->>Cache: contractId
    Cache->>API: GET /api/package-contracts/{id}
    API->>Serviço: findById
    Serviço->>Banco: contrato e atendimentos vinculados
    Banco-->>Serviço: snapshot e estado atual
    Serviço-->>Tela: contract + appointments
    Tela-->>Pessoa: modal com sequência e status
```

## 2. Arquivos e responsabilidades

| Camada | Caminho e linha atual | Responsabilidade |
| --- | --- | --- |
| Backend novo | [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/PackageContractController.java:19](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/PackageContractController.java#L19) | Dois GETs de leitura |
| Backend novo | [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryService.java:31](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryService.java#L31) | Escopo, paginação, snapshot e sessões |
| Backend novo | [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractSummaryResponse.java:7](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractSummaryResponse.java#L7) | Item histórico da contratação |
| Backend novo | [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractDetailResponse.java:5](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractDetailResponse.java#L5) | Detalhe contract + appointments |
| Backend novo | [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractSessionResponse.java:8](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractSessionResponse.java#L8) | Atendimento com data/hora e status |
| Backend alterado | [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/repository/PackageAppointmentContractRepository.java:14](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/repository/PackageAppointmentContractRepository.java#L14) | Consulta paginada no banco |
| Backend alterado | [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/README.md:26](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/README.md#L26) | Contrato e limites da API |
| Frontend novo | [src/features/patients/api/package-contracts.ts:4](../src/features/patients/api/package-contracts.ts#L4) | Tipos e duas consultas RTK Query |
| Frontend novo | [src/features/patients/components/patient-package-history.tsx:24](../src/features/patients/components/patient-package-history.tsx#L24) | Lista, estados remotos e paginação |
| Frontend novo | [src/features/patients/components/package-contract-appointments-modal.tsx:37](../src/features/patients/components/package-contract-appointments-modal.tsx#L37) | Modal de sessões e status textual |
| Frontend alterado | [src/features/patients/pages/patients-page.tsx:36](../src/features/patients/pages/patients-page.tsx#L36) | Estado, consultas, seleção e composição |
| Frontend alterado | [src/features/patients/components/patient-detail-modal.tsx:26](../src/features/patients/components/patient-detail-modal.tsx#L26) | Inserção do histórico no detalhe |
| Frontend alterado | [src/features/patients/components/edit-patient-modal.tsx:24](../src/features/patients/components/edit-patient-modal.tsx#L24) | Inserção do histórico na edição |
| Frontend alterado | [src/lib/base-api.ts:13](../src/lib/base-api.ts#L13) | Tipo de tag para cache |
| Frontend alterado | [src/features/packages/api/package-appointments.ts:64](../src/features/packages/api/package-appointments.ts#L64) | Invalidação após contratação |
| Frontend alterado | [src/features/appointments/api/appointments.ts:92](../src/features/appointments/api/appointments.ts#L92) | Invalidação após mudança de status |
| Frontend alterado | [src/test/server.ts:61](../src/test/server.ts#L61) | Cenários e handlers MSW |
| Teste novo | [src/features/patients/__tests__/patient-package-history.integration.test.tsx:47](../src/features/patients/__tests__/patient-package-history.integration.test.tsx#L47) | Oito cenários da interface |
| Teste novo | [../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryServiceTest.java:52](../../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryServiceTest.java#L52) | Cinco cenários de serviço |
| Teste novo | [../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/packageappointment/PackageContractControllerIntegrationTest.java:33](../../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/packageappointment/PackageContractControllerIntegrationTest.java#L33) | Contrato HTTP em PostgreSQL |
| Documentação alterada | [src/features/patients/README.md:78](../src/features/patients/README.md#L78) | Comportamento local da feature |
| Documentação alterada | [docs/README.md:17](README.md#L17) | Entrada deste guia no índice transversal |

## 3. Backend: do contrato persistido à resposta HTTP

### 3.1. Ponto de partida: confirmação antiga e dados já persistidos

O recurso antigo GET /api/package-appointments/{id} permanece em [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/PackageAppointmentController.java:18](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/PackageAppointmentController.java#L18). Sua resposta de confirmação informa IDs e preview, mas não projeta o status atualizado de cada atendimento. A change criou outro recurso para manter esse contrato anterior intacto.

A confirmação já persistia sourceDescription no contrato e criava cada atendimento com chave pkg:<contractId>:<sequence> em [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java:73](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java#L73) e [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java:82](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java#L82). O contrato já tinha createdAt em [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/model/packageappointment/PackageAppointmentContract.java:47](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/model/packageappointment/PackageAppointmentContract.java#L47). Assim foi possível reconstruir a ordem original sem migration e sem usar startsAt, que pode mudar após a contratação.

**Código preexistente: [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java:72](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java#L72)–88**

```java
        contract.setSourceDescription(definition.getDescription());
        contract.setSourceAllowWeekDayEdit(definition.isAllowWeekDayEdit());
        contract.setConfiguredWeekDays(new LinkedHashSet<>(definition.getWeekDays()));
        contract.setPreviewFingerprint(preview.fingerprint());
        contract.setRequestHash(requestHash(request));
        contract.setPreviewJson(writePreview(preview));
        contractRepository.saveAndFlush(contract);
        BigDecimal price = definition.getTotalPrice().divide(BigDecimal.valueOf(definition.getTotalSessions()), 2, RoundingMode.HALF_UP);
        List<UUID> ids = new ArrayList<>(); int i = 0;
        for (PackageAppointmentSession session : preview.sessions()) {
            AppointmentResponse created = appointmentService.create(new AppointmentRequest(request.patientId(), definition.getUnit().getId(), definition.getService().getId(), request.professionalId(), session.startsAt(), definition.getService().getDurationMinutes(), price), user, "pkg:" + contract.getId() + ":" + (++i));
            var appointment = appointmentRepository.findById(created.id()).orElseThrow(DomainException::tenantResourceNotFound);
            appointment.setPackageContract(contract);
            appointmentRepository.save(appointment);
            ids.add(created.id());
        }
        return new PackageAppointmentConfirmationResponse(contract.getId(), ids, preview);
```

### 3.2. Repositório: paginação real e filtro de unidade

O repositório já tinha consultas por chave de idempotência e por ID/clínica, mas nenhuma página filtrada por paciente. Foi acrescentado um método derivado Spring Data que combina clinicId, patientId e unitId IN, recebe Pageable e devolve Page. A ordenação é aplicada pelo service no PageRequest; não se carrega a coleção inteira para recortar em memória.

**Antes (HEAD): src/main/java/com/agendamento/smart/repository/PackageAppointmentContractRepository.java:1–15**

```java
package com.agendamento.smart.repository;

import com.agendamento.smart.model.packageappointment.PackageAppointmentContract;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface PackageAppointmentContractRepository extends JpaRepository<PackageAppointmentContract, UUID> {
    Optional<PackageAppointmentContract> findByClinicIdAndIdempotencyKey(UUID clinicId, String idempotencyKey);
    Optional<PackageAppointmentContract> findByIdAndClinicId(UUID id, UUID clinicId);
    long countByClinicIdAndServiceId(UUID clinicId, UUID serviceId);
    boolean existsByPackageDefinitionId(UUID packageDefinitionId);
}
```

**Hoje: [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/repository/PackageAppointmentContractRepository.java:1](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/repository/PackageAppointmentContractRepository.java#L1)–19**

```java
package com.agendamento.smart.repository;

import com.agendamento.smart.model.packageappointment.PackageAppointmentContract;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

public interface PackageAppointmentContractRepository extends JpaRepository<PackageAppointmentContract, UUID> {
    Optional<PackageAppointmentContract> findByClinicIdAndIdempotencyKey(UUID clinicId, String idempotencyKey);
    Optional<PackageAppointmentContract> findByIdAndClinicId(UUID id, UUID clinicId);
    Page<PackageAppointmentContract> findByClinicIdAndPatientIdAndUnitIdIn(
            UUID clinicId, UUID patientId, Collection<UUID> unitIds, Pageable pageable);
    long countByClinicIdAndServiceId(UUID clinicId, UUID serviceId);
    boolean existsByPackageDefinitionId(UUID packageDefinitionId);
}
```

### 3.3. DTOs novos: separar resumo, detalhe e atendimento

A lista e o campo contract do detalhe compartilham PackageContractSummaryResponse. description vem de sourceDescription do contrato; totalSessions e totalPrice também vêm do contrato. unitName é o nome atual da unidade, não um snapshot histórico. O JSON da página contém content, page, size, totalElements, totalPages e last, seguindo o PageResponseDTO já existente em [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/PageResponseDTO.java:7](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/PageResponseDTO.java#L7).

PackageContractDetailResponse agrupa o resumo e a lista completa de atendimentos. PackageContractSessionResponse usa LocalDate, LocalTime e o enum AppointmentStatus do backend. Jackson serializa esses records nos nomes dos campos declarados.

| Campo | Origem e significado |
| --- | --- |
| id, patientId, packageId | Identificadores da contratação, paciente e definição administrativa de origem |
| createdAt | Instante em que a contratação foi criada; determina a ordenação da página |
| description | sourceDescription persistida na contratação; pode ser null em registro legado |
| serviceId, unitId | Serviço e unidade associados à contratação |
| unitName | Nome atual da unidade, resolvido a partir da entidade de unidade |
| totalSessions, totalPrice | Quantidade e preço guardados na contratação, preservados mesmo após alterações no pacote administrativo |
| appointments[].id, appointments[].sequence | Identidade do atendimento e posição original no pacote |
| appointments[].date, appointments[].time | Data e hora atuais de startsAt no fuso da unidade contratada |
| appointments[].status | Estado atual persistido no atendimento |

**Hoje: [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractSummaryResponse.java:1](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractSummaryResponse.java#L1)**

```java
package com.agendamento.smart.dtos.packageappointment;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record PackageContractSummaryResponse(
        UUID id,
        UUID patientId,
        UUID packageId,
        Instant createdAt,
        String description,
        UUID serviceId,
        UUID unitId,
        String unitName,
        int totalSessions,
        BigDecimal totalPrice) {}
```

**Hoje: [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractDetailResponse.java:1](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractDetailResponse.java#L1)**

```java
package com.agendamento.smart.dtos.packageappointment;

import java.util.List;

public record PackageContractDetailResponse(
        PackageContractSummaryResponse contract,
        List<PackageContractSessionResponse> appointments) {}
```

**Hoje: [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractSessionResponse.java:1](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/packageappointment/PackageContractSessionResponse.java#L1)**

```java
package com.agendamento.smart.dtos.packageappointment;

import com.agendamento.smart.model.appointment.AppointmentStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record PackageContractSessionResponse(
        UUID id,
        int sequence,
        LocalDate date,
        LocalTime time,
        AppointmentStatus status) {}
```

### 3.4. Controller novo: duas rotas somente de leitura

Antes, não existia PackageContractController nem rota GET /api/package-contracts. O controller novo usa o principal autenticado, exige patientId na lista, define page=0 e size=10 como padrões da API, e delega o escopo e a montagem de DTOs ao service. O frontend solicita size=5 explicitamente. O detalhe recebe o UUID do contrato. Nenhuma dessas rotas modifica dados.

**Hoje: [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/PackageContractController.java:1](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/PackageContractController.java#L1)**

```java
package com.agendamento.smart.controller.packageappointment;

import com.agendamento.smart.dtos.PageResponseDTO;
import com.agendamento.smart.dtos.packageappointment.PackageContractDetailResponse;
import com.agendamento.smart.dtos.packageappointment.PackageContractSummaryResponse;
import com.agendamento.smart.model.user.User;
import com.agendamento.smart.service.packageappointment.PackageContractHistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/package-contracts")
@RequiredArgsConstructor
public class PackageContractController {
    private final PackageContractHistoryService service;

    @GetMapping
    public PageResponseDTO<PackageContractSummaryResponse> findAll(
            @AuthenticationPrincipal User user,
            @RequestParam UUID patientId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return service.findAll(user, patientId, page, size);
    }

    @GetMapping("/{id}")
    public PackageContractDetailResponse findById(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id) {
        return service.findById(user, id);
    }
}
```

### 3.5. Service novo: validação, consulta e sequência original

Em findAll, page negativo ou size fora de 1..100 gera DomainException com PACKAGE_PAGINATION_ERROR e HTTP 400. allowedUnits do principal define os IDs aceitos. requirePatient busca o paciente na clínica e exige vínculo atual com pelo menos uma unidade autorizada. A consulta do repositório inclui clínica, paciente e unidades autorizadas, ordenando por createdAt DESC e id DESC. O ID resolve empates de criação de modo estável. PageResponseDTO.from preserva os metadados do banco.

Em findById, o contrato é buscado por ID e clínica. O paciente precisa continuar visível no escopo do principal, e a unidade do contrato também deve estar autorizada. O paciente pode ter sido transferido entre unidades ainda autorizadas: a leitura histórica permanece possível porque o detalhe não exige que o vínculo atual do paciente seja exatamente com a unidade histórica do contrato. Um usuário de uma única unidade continua impedido de acessar contratos de unidade externa.

A consulta existente de atendimentos retorna todos os vinculados; o service os reordena pelo sufixo numérico da chave persistida pkg:<contractId>:<sequence>. Assim um reagendamento que altera startsAt não altera a sequência contratual. Para cada atendimento, startsAt é convertido para o fuso da unidade do contrato e projetado como data e hora locais, junto do status persistido naquele momento. Um vínculo sem chave válida causa IllegalStateException: o código não inventa uma sequência.

**Hoje: [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryService.java:1](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryService.java#L1)**

```java
package com.agendamento.smart.service.packageappointment;

import com.agendamento.smart.controller.exception.DomainException;
import com.agendamento.smart.dtos.PageResponseDTO;
import com.agendamento.smart.dtos.packageappointment.PackageContractDetailResponse;
import com.agendamento.smart.dtos.packageappointment.PackageContractSessionResponse;
import com.agendamento.smart.dtos.packageappointment.PackageContractSummaryResponse;
import com.agendamento.smart.model.appointment.Appointment;
import com.agendamento.smart.model.packageappointment.PackageAppointmentContract;
import com.agendamento.smart.model.patient.Patient;
import com.agendamento.smart.model.user.User;
import com.agendamento.smart.repository.AppointmentRepository;
import com.agendamento.smart.repository.PackageAppointmentContractRepository;
import com.agendamento.smart.repository.PatientRepository;
import com.agendamento.smart.service.UnitScopeService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneId;
import java.util.Comparator;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PackageContractHistoryService {
    private final PackageAppointmentContractRepository contractRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final UnitScopeService unitScopeService;

    @Transactional(readOnly = true)
    public PageResponseDTO<PackageContractSummaryResponse> findAll(User user, UUID patientId, int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new DomainException("PACKAGE_PAGINATION_ERROR", "Os parâmetros page e size são inválidos.", HttpStatus.BAD_REQUEST);
        }
        Set<UUID> allowedUnitIds = allowedUnitIds(user);
        requirePatient(user, patientId, allowedUnitIds);
        var sort = Sort.by(Sort.Direction.DESC, "createdAt", "id");
        var contracts = contractRepository.findByClinicIdAndPatientIdAndUnitIdIn(
                user.getClinic().getId(), patientId, allowedUnitIds, PageRequest.of(page, size, sort));
        return PageResponseDTO.from(contracts.map(this::summary));
    }

    @Transactional(readOnly = true)
    public PackageContractDetailResponse findById(User user, UUID id) {
        var contract = contractRepository.findByIdAndClinicId(id, user.getClinic().getId())
                .orElseThrow(DomainException::tenantResourceNotFound);
        Set<UUID> allowedUnitIds = allowedUnitIds(user);
        requirePatient(user, contract.getPatient().getId(), allowedUnitIds);
        UUID unitId = contract.getUnit().getId();
        if (!allowedUnitIds.contains(unitId)) {
            throw DomainException.tenantResourceNotFound();
        }
        var appointments = appointmentRepository.findAllByPackageContractIdOrderByStartsAtAsc(id).stream()
                .sorted(Comparator.comparingInt(appointment -> sequence(appointment, id)))
                .map(appointment -> session(appointment, contract))
                .toList();
        return new PackageContractDetailResponse(summary(contract), appointments);
    }

    private Set<UUID> allowedUnitIds(User user) {
        return unitScopeService.allowedUnits(user).stream().map(unit -> unit.getId()).collect(Collectors.toSet());
    }

    private Patient requirePatient(User user, UUID patientId, Set<UUID> allowedUnitIds) {
        var patient = patientRepository.findByIdAndClinicIdWithUnits(patientId, user.getClinic().getId())
                .orElseThrow(DomainException::tenantResourceNotFound);
        if (patient.getUnits().stream().noneMatch(unit -> allowedUnitIds.contains(unit.getId()))) {
            throw DomainException.tenantResourceNotFound();
        }
        return patient;
    }

    private PackageContractSummaryResponse summary(PackageAppointmentContract contract) {
        return new PackageContractSummaryResponse(
                contract.getId(), contract.getPatient().getId(), contract.getPackageDefinition().getId(),
                contract.getCreatedAt(), contract.getSourceDescription(), contract.getService().getId(),
                contract.getUnit().getId(), contract.getUnit().getName(),
                contract.getTotalSessions(), contract.getTotalPrice());
    }

    private PackageContractSessionResponse session(Appointment appointment, PackageAppointmentContract contract) {
        var local = appointment.getStartsAt().atZone(ZoneId.of(contract.getUnit().getTimeZone()));
        return new PackageContractSessionResponse(
                appointment.getId(), sequence(appointment, contract.getId()),
                local.toLocalDate(), local.toLocalTime(), appointment.getStatus());
    }

    private int sequence(Appointment appointment, UUID contractId) {
        String prefix = "pkg:" + contractId + ":";
        String key = appointment.getIdempotencyKey();
        if (key == null || !key.startsWith(prefix)) {
            throw new IllegalStateException("Atendimento de pacote sem sequência persistida.");
        }
        try {
            int sequence = Integer.parseInt(key.substring(prefix.length()));
            if (sequence < 1) throw new NumberFormatException();
            return sequence;
        } catch (NumberFormatException exception) {
            throw new IllegalStateException("Sequência de atendimento de pacote inválida.", exception);
        }
    }
}
```

### 3.6. Contrato HTTP e limites

| Leitura | Entrada | Resposta | Erros e observações |
| --- | --- | --- | --- |
| GET /api/package-contracts | patientId obrigatório; page zero-based, padrão 0; size padrão 10, permitido 1..100 | PageResponseDTO de PackageContractSummaryResponse, ordem createdAt DESC, id DESC | 400 para parâmetros inválidos; 404 TENANT_RESOURCE_NOT_FOUND para paciente fora do escopo; 401 sem autenticação |
| GET /api/package-contracts/{id} | ID UUID do contrato | contract + appointments, cada um com id, sequence, date, time e status | 404 TENANT_RESOURCE_NOT_FOUND fora do escopo; dado legado sem sequência válida provoca falha 500 |

Os status atuais declarados pelo enum da API são AGENDADO, ATENDENDO, CANCELADO, FALTA e FINALIZADO. O frontend já tem rótulo para REAGENDADO, mas esse valor não é emitido por este enum do backend. A descrição de um contrato legado sem sourceDescription pode ser null. A nova consulta não calcula saldo, não cria reposições, não altera preço e não altera o endpoint legado.

Exemplo ilustrativo de requisição e resposta, com identificadores sintéticos. Ele explicita o formato HTTP; os dados reais vêm do banco autorizado pela sessão.

```http
GET /api/package-contracts?patientId=00000000-0000-4000-8000-000000000001&page=0&size=5
Authorization: Bearer <token>
```

```json
{
  "content": [
    {
      "id": "00000000-0000-4000-8000-000000000002",
      "patientId": "00000000-0000-4000-8000-000000000001",
      "packageId": "00000000-0000-4000-8000-000000000003",
      "createdAt": "2026-12-27T12:00:00Z",
      "description": "Pacote contratado",
      "serviceId": "00000000-0000-4000-8000-000000000004",
      "unitId": "00000000-0000-4000-8000-000000000005",
      "unitName": "Unidade Centro",
      "totalSessions": 6,
      "totalPrice": 300.00
    }
  ],
  "page": 0,
  "size": 5,
  "totalElements": 1,
  "totalPages": 1,
  "last": true
}
```

```http
GET /api/package-contracts/00000000-0000-4000-8000-000000000002
Authorization: Bearer <token>
```

```json
{
  "contract": {
    "id": "00000000-0000-4000-8000-000000000002",
    "patientId": "00000000-0000-4000-8000-000000000001",
    "packageId": "00000000-0000-4000-8000-000000000003",
    "createdAt": "2026-12-27T12:00:00Z",
    "description": "Pacote contratado",
    "serviceId": "00000000-0000-4000-8000-000000000004",
    "unitId": "00000000-0000-4000-8000-000000000005",
    "unitName": "Unidade Centro",
    "totalSessions": 6,
    "totalPrice": 300.00
  },
  "appointments": [
    {
      "id": "00000000-0000-4000-8000-000000000006",
      "sequence": 1,
      "date": "2027-01-03",
      "time": "08:00:00",
      "status": "FINALIZADO"
    }
  ]
}
```

A descrição de contrato continua preservada se o pacote administrativo for renomeado, descrito de outra forma ou inativado. O README da API recebeu essa documentação em [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/README.md:26](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/README.md#L26).

### 3.7. Testes do backend

O teste HTTP em PostgreSQL temporário cria duas clínicas, dois pacientes na mesma clínica, contratos com datas iguais e diferentes, atendimentos vinculados e um pacote administrativo alterado/inativo. Ele confirma as páginas 0, 1 e 2, o desempate por ID, totais, vazio, separação por patientId, respostas ADMIN e USER, 404 para outra clínica, 400 para size=101, snapshot preservado, status e horário atuais e compatibilidade do GET antigo. O ponto de entrada está em [../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/packageappointment/PackageContractControllerIntegrationTest.java:33](../../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/packageappointment/PackageContractControllerIntegrationTest.java#L33).

O teste de serviço verifica o Pageable e a ordenação, recusa de paciente fora da clínica, sequência original após alteração do horário, histórico após transferência entre unidades autorizadas e recusa de unidade fora do escopo. Os métodos começam em [../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryServiceTest.java:52](../../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryServiceTest.java#L52).

Para deixar cada detalhe auditável, os dois arquivos de teste novos estão reproduzidos no Apêndice A, com caminho e linha inicial; as senhas sintéticas da fixture foram omitidas.

## 4. Frontend: consultas, cache e composição da interface

### 4.1. Tipos e consultas RTK Query novos

Antes, a feature patients possuía a consulta de paciente, mas não uma tipagem de contratação histórica nem chamadas aos novos recursos. package-contracts.ts foi adicionado com os campos exatos do DTO, metadados de página, tipo de atendimento e duas queries. A lista usa o paciente como tag de cache PATIENT-<id>; o detalhe usa o ID do contrato. Isso separa consultas de pacientes e contratos diferentes.

**Hoje: [src/features/patients/api/package-contracts.ts:1](../src/features/patients/api/package-contracts.ts#L1)**

```typescript
import type { AppointmentStatus } from '@/@types/appointment'
import { baseApi } from '@/lib/base-api'

export interface PackageContractSummary {
  id: string
  patientId: string
  packageId: string
  createdAt: string
  description: string | null
  serviceId: string
  unitId: string
  unitName: string
  totalSessions: number
  totalPrice: string
}

export interface PackageContractPage {
  content: PackageContractSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export interface PackageContractSession {
  id: string
  sequence: number
  date: string
  time: string
  status: AppointmentStatus
}

export interface PackageContractDetail {
  contract: PackageContractSummary
  appointments: PackageContractSession[]
}

export interface PatientPackageContractsQuery {
  patientId: string
  page: number
  size: number
}

export const packageContractsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPatientPackageContracts: builder.query<
      PackageContractPage,
      PatientPackageContractsQuery
    >({
      query: (params) => ({ url: '/api/package-contracts', params }),
      providesTags: (_result, _error, { patientId }) => [
        { type: 'PackageContract', id: `PATIENT-${patientId}` },
      ],
    }),
    getPackageContractDetail: builder.query<PackageContractDetail, string>({
      query: (id) => ({ url: `/api/package-contracts/${id}` }),
      providesTags: (_result, _error, id) => [
        { type: 'PackageContract', id },
      ],
    }),
  }),
})

export const {
  useGetPatientPackageContractsQuery,
  useGetPackageContractDetailQuery,
} = packageContractsApi
```

### 4.2. Tag do cache e atualização depois de mutações

A base RTK Query passou a conhecer PackageContract. A confirmação de pacote invalida a página do paciente que contratou; as mutações de status e de início coletivo invalidam as consultas de contratos. Com uma tela aberta, RTK Query refaz a leitura e obtém o status persistido. O código não altera localmente o status com base na data nem assume que a confirmação criou uma página específica.

**Tag registrada — antes e hoje:**

**Antes (HEAD): src/lib/base-api.ts:7–16**

```typescript
  baseQuery: axiosBaseQuery,
  tagTypes: [
    'Appointment',
    'Session',
    'Profile',
    'PatientCatalog',
    'UnitCatalog',
    'ServiceCatalog',
    'ProfessionalCatalog',
    'ServiceOffering',
```

**Hoje: [src/lib/base-api.ts:7](../src/lib/base-api.ts#L7)–17**

```typescript
  baseQuery: axiosBaseQuery,
  tagTypes: [
    'Appointment',
    'Session',
    'Profile',
    'PatientCatalog',
    'PackageContract',
    'UnitCatalog',
    'ServiceCatalog',
    'ProfessionalCatalog',
    'ServiceOffering',
```

**Confirmação de pacote — antes e hoje:**

**Antes (HEAD): src/features/packages/api/package-appointments.ts:55–66**

```typescript
      query: ({ data, fingerprint, idempotencyKey }) => ({
        url: '/api/package-appointments/confirm',
        method: 'POST',
        data,
        headers: {
          'Idempotency-Key': idempotencyKey ?? crypto.randomUUID(),
          ...(fingerprint ? { 'X-Preview-Fingerprint': fingerprint } : {}),
        },
      }),
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
    }),
  }),
```

**Hoje: [src/features/packages/api/package-appointments.ts:55](../src/features/packages/api/package-appointments.ts#L55)–69**

```typescript
      query: ({ data, fingerprint, idempotencyKey }) => ({
        url: '/api/package-appointments/confirm',
        method: 'POST',
        data,
        headers: {
          'Idempotency-Key': idempotencyKey ?? crypto.randomUUID(),
          ...(fingerprint ? { 'X-Preview-Fingerprint': fingerprint } : {}),
        },
      }),
      invalidatesTags: (_result, _error, { data }) => [
        { type: 'Appointment', id: 'LIST' },
        { type: 'PackageContract', id: `PATIENT-${data.patientId}` },
      ],
    }),
  }),
```

**Mudanças de status de atendimento — antes e hoje:**

**Antes (HEAD): src/features/appointments/api/appointments.ts:83–106**

```typescript
    updateAppointmentStatus: builder.mutation<
      Appointment,
      { id: string; status: AppointmentStatusCommand }
    >({
      query: ({ id, status }) => ({
        url: `/api/appointments/${id}/status`,
        method: 'PATCH',
        data: { status },
      }),
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
    }),
    startCurrentHour: builder.mutation<
      StartCurrentHourResponse,
      StartCurrentHourInput
    >({
      query: (data) => ({
        url: '/api/appointments/start-current-hour',
        method: 'POST',
        data,
      }),
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
    }),
    getAppointments: builder.query<
      Appointment[],
```

**Hoje: [src/features/appointments/api/appointments.ts:83](../src/features/appointments/api/appointments.ts#L83)–111**

```typescript
    updateAppointmentStatus: builder.mutation<
      Appointment,
      { id: string; status: AppointmentStatusCommand }
    >({
      query: ({ id, status }) => ({
        url: `/api/appointments/${id}/status`,
        method: 'PATCH',
        data: { status },
      }),
      invalidatesTags: [
        { type: 'Appointment', id: 'LIST' },
        'PackageContract',
      ],
    }),
    startCurrentHour: builder.mutation<
      StartCurrentHourResponse,
      StartCurrentHourInput
    >({
      query: (data) => ({
        url: '/api/appointments/start-current-hour',
        method: 'POST',
        data,
      }),
      invalidatesTags: [
        { type: 'Appointment', id: 'LIST' },
        'PackageContract',
      ],
    }),
    getAppointments: builder.query<
```

### 4.3. Página de pacientes: estado e consultas independentes

A grade principal já tinha pageIndex e PAGE_SIZE=5. O histórico ganhou contractPage próprio, CONTRACT_PAGE_SIZE=5, activeContract e uma referência ao botão que abriu o modal. historyPatientId usa editingId durante a edição e selectedId no detalhe. A query da lista é ignorada quando não há paciente ou quando ambos os modais do paciente estão fechados; a query do contrato só roda quando existe activeContract e refaz a leitura ao reabrir. currentData evita apresentar a última resposta de outro paciente ou de outro contrato enquanto os novos argumentos são carregados.

**Antes — somente a página e a seleção do paciente:**

**Antes (HEAD): src/features/patients/pages/patients-page.tsx:31–55**

```tsx
export function Patient() {
  const [pageIndex, setPageIndex] = useState(0)
  const [filters, setFilters] = useState<PatientFilters>(emptyFilters)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const detailReturnFocus = useRef<HTMLElement | null>(null)
  const editReturnFocus = useRef<HTMLElement | null>(null)

  const sessionQuery = useGetAppointmentSessionQuery()
  const unitsQuery = useGetUnitsQuery()
  const patientsQuery = useGetPatientPageQuery({
    page: pageIndex,
    size: PAGE_SIZE,
    name: filters.name || undefined,
    unitId: filters.unitId,
    status: filters.status,
  })
  const detailQuery = useGetPatientQuery(selectedId ?? '', {
    skip: !selectedId,
  })
  const [updatePatient, updatePatientState] = useUpdatePatientMutation()
  const [updatePatientStatus, updatePatientStatusState] =
    useUpdatePatientStatusMutation()
```

**Hoje — estados e duas consultas do histórico:**

**Hoje: [src/features/patients/pages/patients-page.tsx:35](../src/features/patients/pages/patients-page.tsx#L35)–77**

```tsx
const PAGE_SIZE = 5
const CONTRACT_PAGE_SIZE = 5
const emptyFilters: PatientFilters = { name: '' }

export function Patient() {
  const [pageIndex, setPageIndex] = useState(0)
  const [filters, setFilters] = useState<PatientFilters>(emptyFilters)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [contractPage, setContractPage] = useState(0)
  const [activeContract, setActiveContract] =
    useState<PackageContractSummary | null>(null)
  const detailReturnFocus = useRef<HTMLElement | null>(null)
  const editReturnFocus = useRef<HTMLElement | null>(null)
  const contractReturnFocus = useRef<HTMLElement | null>(null)

  const sessionQuery = useGetAppointmentSessionQuery()
  const unitsQuery = useGetUnitsQuery()
  const patientsQuery = useGetPatientPageQuery({
    page: pageIndex,
    size: PAGE_SIZE,
    name: filters.name || undefined,
    unitId: filters.unitId,
    status: filters.status,
  })
  const detailQuery = useGetPatientQuery(selectedId ?? '', {
    skip: !selectedId,
  })
  const historyPatientId = editingId ?? selectedId
  const contractsQuery = useGetPatientPackageContractsQuery(
    {
      patientId: historyPatientId ?? '',
      page: contractPage,
      size: CONTRACT_PAGE_SIZE,
    },
    { skip: !historyPatientId || (!detailOpen && !editOpen) },
  )
  const contractDetailQuery = useGetPackageContractDetailQuery(
    activeContract?.id ?? '',
    { skip: !activeContract, refetchOnMountOrArgChange: true },
  )
```

**Antes — dados do paciente sem o histórico:**

**Antes (HEAD): src/features/patients/pages/patients-page.tsx:72–85**

```tsx

  const response = patientsQuery.data
  const patients = response?.content ?? []
  const selectedListItem =
    patients.find((patient) => patient.id === selectedId) ?? null
  const selectedPatient = selectedId
    ? detailQuery.data ?? selectedListItem
    : null
  const editingPatient = editingId
    ? detailQuery.data ?? patients.find((patient) => patient.id === editingId) ?? null
    : null

  useEffect(() => {
    if (selectedId && !patients.some((patient) => patient.id === selectedId)) {
```

**Hoje — currentData e componente compartilhado:**

**Hoje: [src/features/patients/pages/patients-page.tsx:98](../src/features/patients/pages/patients-page.tsx#L98)–122**

```tsx
  const response = patientsQuery.data
  const patients = response?.content ?? []
  const selectedListItem =
    patients.find((patient) => patient.id === selectedId) ?? null
  const selectedPatient = selectedId
    ? detailQuery.currentData ?? selectedListItem
    : null
  const editingPatient = editingId
    ? detailQuery.currentData ?? patients.find((patient) => patient.id === editingId) ?? null
    : null

  const history = historyPatientId ? (
    <PatientPackageHistory
      data={contractsQuery.currentData}
      isLoading={contractsQuery.isLoading}
      isFetching={contractsQuery.isFetching}
      isError={contractsQuery.isError}
      onRetry={() => void contractsQuery.refetch()}
      onPageChange={(page) => setContractPage(page)}
      onOpenContract={(contract, trigger) => {
        contractReturnFocus.current = trigger
        setActiveContract(contract)
      }}
    />
  ) : null
```

Ao selecionar outro paciente, contractPage retorna a zero e activeContract é limpo. Ao abrir a edição do mesmo paciente, a página do histórico permanece; os campos do formulário continuam locais ao modal. Enquanto o modal de atendimentos está aberto, a tentativa de fechar o modal de paciente é ignorada. No fechamento do atendimento, requestAnimationFrame devolve o foco ao acionador, se ele ainda estiver no DOM.

**Antes — seleção e fechamento sem contrato ativo:**

**Antes (HEAD): src/features/patients/pages/patients-page.tsx:103–145**

```tsx
  }

  function selectPatient(patient: PatientListItem, trigger?: HTMLElement) {
    setSelectedId(patient.id)
    detailReturnFocus.current =
      trigger ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null)
    setDetailOpen(true)
  }

  function openEditModal(patient: PatientListItem, trigger?: HTMLElement) {
    editReturnFocus.current =
      trigger ??
      detailReturnFocus.current ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null)
    setSelectedId(patient.id)
    setDetailOpen(false)
    setEditingId(patient.id)
    setEditOpen(true)
  }

  function handleDetailOpenChange(open: boolean) {
    setDetailOpen(open)

    if (!open) {
      requestAnimationFrame(() => detailReturnFocus.current?.focus())
    }
  }

  function handleEditOpenChange(open: boolean) {
    setEditOpen(open)

    if (!open) {
      setEditingId(null)
      requestAnimationFrame(() => editReturnFocus.current?.focus())
    }
  }

  async function submitEdit(data: UpdatePatientInput) {
```

**Hoje — seleção, fechamento e foco do contrato:**

**Hoje: [src/features/patients/pages/patients-page.tsx:145](../src/features/patients/pages/patients-page.tsx#L145)–204**

```tsx
  function selectPatient(patient: PatientListItem, trigger?: HTMLElement) {
    if (selectedId !== patient.id) {
      setContractPage(0)
      setActiveContract(null)
    }
    setSelectedId(patient.id)
    detailReturnFocus.current =
      trigger ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null)
    setDetailOpen(true)
  }

  function openEditModal(patient: PatientListItem, trigger?: HTMLElement) {
    if (selectedId !== patient.id) {
      setContractPage(0)
      setActiveContract(null)
    }
    editReturnFocus.current =
      trigger ??
      detailReturnFocus.current ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null)
    setSelectedId(patient.id)
    setDetailOpen(false)
    setEditingId(patient.id)
    setEditOpen(true)
  }

  function handleDetailOpenChange(open: boolean) {
    if (!open && activeContract) return
    setDetailOpen(open)

    if (!open) {
      requestAnimationFrame(() => detailReturnFocus.current?.focus())
    }
  }

  function handleEditOpenChange(open: boolean) {
    if (!open && activeContract) return
    setEditOpen(open)

    if (!open) {
      setEditingId(null)
      requestAnimationFrame(() => editReturnFocus.current?.focus())
    }
  }

  function handleContractOpenChange(open: boolean) {
    if (!open) {
      setActiveContract(null)
      requestAnimationFrame(() => {
        if (contractReturnFocus.current?.isConnected) {
          contractReturnFocus.current.focus()
        }
      })
    }
  }
```

A página injeta a mesma árvore de histórico no detalhe e na edição e monta o modal de atendimentos junto a eles. O histórico é somente leitura e não entra no payload de UpdatePatientInput.

**Antes — composição dos modais de paciente:**

**Antes (HEAD): src/features/patients/pages/patients-page.tsx:237–259**

```tsx
        isError={detailQuery.isError}
        statusUpdating={updatePatientStatusState.isLoading}
        canManage={isAdmin}
        onOpenChange={handleDetailOpenChange}
        onEdit={openEditModal}
        onToggleStatus={(patient) => void toggleStatus(patient)}
      />

      <PatientEditModal
        open={editOpen}
        patient={editingPatient}
        units={units}
        isLoading={Boolean(editingId && detailQuery.isLoading)}
        isSaving={updatePatientState.isLoading}
        onOpenChange={handleEditOpenChange}
        onSubmit={(data) => void submitEdit(data)}
      />

      {patientsQuery.isFetching && !patientsQuery.isLoading ? (
        <p className="sr-only" role="status" aria-live="polite">
          Atualizando lista de pacientes...
        </p>
      ) : null}
```

**Hoje — histórico em ambos os modais e detalhe de atendimento:**

**Hoje: [src/features/patients/pages/patients-page.tsx:293](../src/features/patients/pages/patients-page.tsx#L293)–327**

```tsx
      <PatientDetailModal
        open={detailOpen}
        patient={selectedPatient}
        unitNames={unitNames}
        isLoading={detailQuery.isLoading}
        isError={detailQuery.isError}
        statusUpdating={updatePatientStatusState.isLoading}
        canManage={isAdmin}
        history={history}
        onOpenChange={handleDetailOpenChange}
        onEdit={openEditModal}
        onToggleStatus={(patient) => void toggleStatus(patient)}
      />

      <PatientEditModal
        open={editOpen}
        patient={editingPatient}
        units={units}
        isLoading={Boolean(editingId && detailQuery.isLoading)}
        isSaving={updatePatientState.isLoading}
        history={history}
        onOpenChange={handleEditOpenChange}
        onSubmit={(data) => void submitEdit(data)}
      />

      <PackageContractAppointmentsModal
        open={Boolean(activeContract)}
        contract={activeContract}
        data={contractDetailQuery.currentData}
        isFetching={contractDetailQuery.isFetching}
        isError={contractDetailQuery.isError}
        onRetry={() => void contractDetailQuery.refetch()}
        onOpenChange={handleContractOpenChange}
      />

```

### 4.4. Modais existentes: pontos de inserção

PatientDetailModal passou a aceitar history?: ReactNode e o renderiza após os dados cadastrais, antes das ações. Assim BASIC pode ler o histórico no detalhe, mas continua sem os controles administrativos de edição. PatientEditModal recebe o mesmo nó dentro do formulário, após as unidades e antes de erros/rodapé. Como os botões do histórico usam type=button, eles não submetem o formulário. O modal de edição passou a limitar a altura a 90vh e a rolar internamente para acomodar páginas e tela estreita.

**Detalhe — antes e hoje:**

**Antes (HEAD): src/features/patients/components/patient-detail-modal.tsx:18–30**

```tsx
  open: boolean
  patient: PatientListItem | null
  unitNames: ReadonlyMap<string, string>
  isLoading?: boolean
  isError?: boolean
  statusUpdating?: boolean
  canManage?: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (patient: PatientListItem, trigger: HTMLElement) => void
  onToggleStatus: (patient: PatientListItem) => void
}

function formatDate(value: string) {
```

**Hoje: [src/features/patients/components/patient-detail-modal.tsx:19](../src/features/patients/components/patient-detail-modal.tsx#L19)–31**

```tsx
  open: boolean
  patient: PatientListItem | null
  unitNames: ReadonlyMap<string, string>
  isLoading?: boolean
  isError?: boolean
  statusUpdating?: boolean
  canManage?: boolean
  history?: ReactNode
  onOpenChange: (open: boolean) => void
  onEdit: (patient: PatientListItem, trigger: HTMLElement) => void
  onToggleStatus: (patient: PatientListItem) => void
}

```

**Antes (HEAD): src/features/patients/components/patient-detail-modal.tsx:119–133**

```tsx
              <div>
                <dt className="text-muted-foreground">Unidades vinculadas</dt>
                <dd className="font-medium">
                  {unitLabel(patient.unitIds, unitNames)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 border-t pt-4">
              {canManage ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(event) => onEdit(patient, event.currentTarget)}
```

**Hoje: [src/features/patients/components/patient-detail-modal.tsx:123](../src/features/patients/components/patient-detail-modal.tsx#L123)–135**

```tsx
                <dt className="text-muted-foreground">Unidades vinculadas</dt>
                <dd className="font-medium">
                  {unitLabel(patient.unitIds, unitNames)}
                </dd>
              </div>
            </dl>

            {history}

            <div className="flex flex-wrap gap-2 border-t pt-4">
              {canManage ? (
                <>
                  <Button
```

**Edição — antes e hoje:**

**Antes (HEAD): src/features/patients/components/edit-patient-modal.tsx:19–29**

```tsx
  open: boolean
  patient: PatientListItem | null
  units: UnitOption[]
  isLoading?: boolean
  isSaving?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: UpdatePatientInput) => void
}

interface PatientEditForm {
  name: string
```

**Hoje: [src/features/patients/components/edit-patient-modal.tsx:19](../src/features/patients/components/edit-patient-modal.tsx#L19)–30**

```tsx
  open: boolean
  patient: PatientListItem | null
  units: UnitOption[]
  isLoading?: boolean
  isSaving?: boolean
  history?: ReactNode
  onOpenChange: (open: boolean) => void
  onSubmit: (data: UpdatePatientInput) => void
}

interface PatientEditForm {
  name: string
```

**Antes (HEAD): src/features/patients/components/edit-patient-modal.tsx:80–89**

```tsx
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar paciente</DialogTitle>
          <DialogDescription>
            Atualize o nome e as unidades vinculadas ao paciente.
          </DialogDescription>
```

**Hoje: [src/features/patients/components/edit-patient-modal.tsx:83](../src/features/patients/components/edit-patient-modal.tsx#L83)–90**

```tsx

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar paciente</DialogTitle>
          <DialogDescription>
            Atualize o nome e as unidades vinculadas ao paciente.
```

**Antes (HEAD): src/features/patients/components/edit-patient-modal.tsx:133–145**

```tsx
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Nenhuma unidade autorizada foi encontrada.
                </p>
              )}
            </fieldset>

            {error ? (
              <p className="text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}
```

**Hoje: [src/features/patients/components/edit-patient-modal.tsx:138](../src/features/patients/components/edit-patient-modal.tsx#L138)–149**

```tsx
                  Nenhuma unidade autorizada foi encontrada.
                </p>
              )}
            </fieldset>

            {history}

            {error ? (
              <p className="text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}
```

### 4.5. Lista nova: conteúdo, estados e paginação

PatientPackageHistory recebe dados remotos e callbacks, sem chamar Axios diretamente. Mostra erro antes do vazio, oferece Tentar novamente, mostra carregamento quando ainda não há dados e renderiza itens somente da página recebida. Cada item usa description do snapshot, data formatada em pt-BR, unitName e totalSessions. A interface mantém o fallback explícito quando descrição ou unidade não estão disponíveis. Os botões Anterior e Próxima usam os metadados da API e ficam desabilitados na borda da paginação ou durante a atualização. A linha não oferece edição ou mutação.

**Hoje: [src/features/patients/components/patient-package-history.tsx:1](../src/features/patients/components/patient-package-history.tsx#L1)**

```tsx
import type {
  PackageContractPage,
  PackageContractSummary,
} from '../api/package-contracts'
import { Button } from '@/components/ui/button'

interface PatientPackageHistoryProps {
  data?: PackageContractPage
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onPageChange: (page: number) => void
  onOpenContract: (contract: PackageContractSummary, trigger: HTMLElement) => void
}

function dateLabel(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Data indisponível'
    : new Intl.DateTimeFormat('pt-BR').format(date)
}

export function PatientPackageHistory({
  data,
  isLoading,
  isFetching,
  isError,
  onRetry,
  onPageChange,
  onOpenContract,
}: PatientPackageHistoryProps) {
  return (
    <section className="space-y-3 border-t pt-4" aria-label="Pacotes contratados">
      <h3 className="text-base font-semibold">Pacotes contratados</h3>

      {isError ? (
        <div className="space-y-2" role="alert">
          <p>Não foi possível carregar os pacotes contratados.</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Tentar novamente
          </Button>
        </div>
      ) : isLoading || (isFetching && !data) ? (
        <p role="status">Carregando pacotes contratados...</p>
      ) : data?.content.length ? (
        <>
          <ul className="space-y-2">
            {data.content.map((contract) => (
              <li key={contract.id} className="rounded-md border p-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-medium">
                      {contract.description || 'Descrição indisponível'}
                    </p>
                    <p className="text-muted-foreground">
                      Contratado em {dateLabel(contract.createdAt)} ·{' '}
                      {contract.unitName || 'Unidade indisponível'}
                    </p>
                    <p>{contract.totalSessions} atendimento(s) contratado(s)</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={(event) =>
                      onOpenContract(contract, event.currentTarget)
                    }
                    aria-label={`Ver atendimentos do pacote ${contract.description || contract.id}`}
                  >
                    Ver atendimentos
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>
              {data.totalElements} pacote(s) contratado(s) · Página{' '}
              {data.page + 1} de {data.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.page <= 0}
                onClick={() => onPageChange(data.page - 1)}
                aria-label="Página anterior dos pacotes"
              >
                Anterior
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.last}
                onClick={() => onPageChange(data.page + 1)}
                aria-label="Próxima página dos pacotes"
              >
                Próxima
              </Button>
            </div>
          </div>
        </>
      ) : (
        <p>Nenhum pacote contratado para este paciente.</p>
      )}
    </section>
  )
}
```

### 4.6. Modal novo: atendimentos e status atuais

PackageContractAppointmentsModal apresenta a descrição do contrato selecionado, a quantidade originalmente contratada e os atendimentos devolvidos pelo detalhe. Ordena uma cópia por sequence, mostra data e hora locais recebidas da API e converte o enum em texto. A API atual emite cinco status; o mapa frontend também reconhece REAGENDADO para compatibilidade futura. O modal distingue falha, carregamento e lista vazia, com nova tentativa. DialogContent usa altura máxima e rolagem, enquanto a página controla o retorno de foco.

**Hoje: [src/features/patients/components/package-contract-appointments-modal.tsx:1](../src/features/patients/components/package-contract-appointments-modal.tsx#L1)**

```tsx
import type { AppointmentStatus } from '@/@types/appointment'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type {
  PackageContractDetail,
  PackageContractSummary,
} from '../api/package-contracts'

interface PackageContractAppointmentsModalProps {
  open: boolean
  contract: PackageContractSummary | null
  data?: PackageContractDetail
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onOpenChange: (open: boolean) => void
}

const statusLabels: Record<AppointmentStatus, string> = {
  AGENDADO: 'Aguardando atendimento',
  ATENDENDO: 'Em atendimento',
  FINALIZADO: 'Atendida',
  CANCELADO: 'Cancelado',
  FALTA: 'Falta',
  REAGENDADO: 'Reagendado',
}

function dateLabel(value: string) {
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : 'Data indisponível'
}

export function PackageContractAppointmentsModal({
  open,
  contract,
  data,
  isFetching,
  isError,
  onRetry,
  onOpenChange,
}: PackageContractAppointmentsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Atendimentos do pacote</DialogTitle>
          <DialogDescription>
            {contract?.description || 'Descrição da contratação indisponível'}
          </DialogDescription>
        </DialogHeader>

        {isError ? (
          <div className="space-y-2" role="alert">
            <p>Não foi possível carregar os atendimentos deste pacote.</p>
            <Button type="button" variant="outline" onClick={onRetry}>
              Tentar novamente
            </Button>
          </div>
        ) : isFetching && !data ? (
          <p role="status">Carregando atendimentos...</p>
        ) : data ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {data.contract.totalSessions} atendimento(s) contratado(s)
            </p>
            {data.appointments.length ? (
              <ol className="space-y-2">
                {[...data.appointments]
                  .sort((a, b) => a.sequence - b.sequence)
                  .map((appointment) => (
                    <li key={appointment.id} className="rounded-md border p-3 text-sm">
                      <p className="font-medium">
                        Atendimento {appointment.sequence} ·{' '}
                        {dateLabel(appointment.date)} às{' '}
                        {appointment.time.slice(0, 5)}
                      </p>
                      <p>Status: {statusLabels[appointment.status] ?? 'Indisponível'}</p>
                    </li>
                  ))}
              </ol>
            ) : (
              <p>Nenhum atendimento vinculado foi retornado.</p>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
```

### 4.7. Mock MSW e testes de interface

Antes, ApiScenario e os handlers do MSW não representavam contratações históricas. Foram acrescentadas coleções por paciente/contrato, rastreamento das queries, atraso e erros controláveis. O handler da lista filtra patientId, ordena createdAt e ID decrescentes e fatia pela página, reproduzindo a forma do contrato HTTP. O handler do detalhe devolve 404 quando não há contrato. O mock da mutação de status atualiza também os atendimentos nas respostas de detalhe, permitindo testar o refetch real provocado pela invalidação.

**Cenário do mock antes (HEAD): src/test/server.ts:54–60**

```typescript
  patientStatusUpdateErrorCode: string | null
  patientStatusUpdateRequests: { id: string; active: boolean }[]
  patientQueries: URLSearchParams[]
  appointmentPatientQueries: URLSearchParams[]
  createdPatient: TestPatientListItem
  refreshRequests: number
  refreshErrorStatus: number | null
```

**Cenário do mock hoje: [src/test/server.ts:58](../src/test/server.ts#L58)–67**

```typescript
  patientStatusUpdateErrorCode: string | null
  patientStatusUpdateRequests: { id: string; active: boolean }[]
  patientQueries: URLSearchParams[]
  packageContracts: PackageContractSummary[]
  packageContractDetails: Record<string, PackageContractDetail>
  packageContractQueries: URLSearchParams[]
  packageContractDetailQueries: string[]
  packageContractListErrorStatus: number | null
  packageContractDetailErrorStatus: number | null
  packageContractDelayMs: number
```

As propriedades são inicializadas com coleção vazia, mapa vazio, registros de consulta vazios, erros nulos e atraso zero em [src/test/server.ts:121](../src/test/server.ts#L121). Isso evita histórico fictício no cenário padrão.

**Antes — sequência dos handlers sem histórico:**

**Antes (HEAD): src/test/server.ts:309–318**

```typescript
          { code: 'TENANT_RESOURCE_NOT_FOUND', message: 'Cadastro não encontrado' },
          { status: 404 },
        )
  }),
  http.get('http://localhost:8080/api/patients', ({ request }) =>
    appointmentPatientCatalogResponse(request),
  ),
  http.post('http://localhost:8080/patient/save', async ({ request }) => {
    const payload = (await request.json()) as Record<string, unknown>
    apiScenario.patientCreateRequests.push(payload)
```

**Hoje — handlers de lista e detalhe:**

**Hoje: [src/test/server.ts:331](../src/test/server.ts#L331)–382**

```typescript
  http.get('http://localhost:8080/api/patients', ({ request }) =>
    appointmentPatientCatalogResponse(request),
  ),
  http.get('http://localhost:8080/api/package-contracts', async ({ request }) => {
    const query = new URL(request.url).searchParams
    apiScenario.packageContractQueries.push(query)
    if (apiScenario.packageContractDelayMs > 0) {
      await delay(apiScenario.packageContractDelayMs)
    }
    if (apiScenario.packageContractListErrorStatus) {
      return HttpResponse.json(
        { code: 'PACKAGE_CONTRACT_LIST_FAILED' },
        { status: apiScenario.packageContractListErrorStatus },
      )
    }
    const page = Number(query.get('page') ?? 0)
    const size = Number(query.get('size') ?? 5)
    const filtered = apiScenario.packageContracts
      .filter((contract) => contract.patientId === query.get('patientId'))
      .sort(
        (a, b) =>
          b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
      )
    const totalPages = Math.ceil(filtered.length / size)
    return HttpResponse.json({
      content: filtered.slice(page * size, (page + 1) * size),
      page,
      size,
      totalElements: filtered.length,
      totalPages,
      last: totalPages === 0 || page >= totalPages - 1,
    })
  }),
  http.get('http://localhost:8080/api/package-contracts/:id', async ({ params }) => {
    const id = String(params.id)
    apiScenario.packageContractDetailQueries.push(id)
    if (apiScenario.packageContractDelayMs > 0) {
      await delay(apiScenario.packageContractDelayMs)
    }
    if (apiScenario.packageContractDetailErrorStatus) {
      return HttpResponse.json(
        { code: 'PACKAGE_CONTRACT_DETAIL_FAILED' },
        { status: apiScenario.packageContractDetailErrorStatus },
      )
    }
    const detail = apiScenario.packageContractDetails[id]
    return detail
      ? HttpResponse.json(detail)
      : HttpResponse.json(
          { code: 'TENANT_RESOURCE_NOT_FOUND' },
          { status: 404 },
        )
```

**Antes — mutação alterava só a agenda no mock:**

**Antes (HEAD): src/test/server.ts:596–608**

```typescript
      const updatedAppointment = {
        ...apiScenario.appointments[index],
        status:
          payload.status as (typeof apiScenario.appointments)[number]['status'],
        updatedAt: '2026-08-13T16:00:00.000Z',
      }
      apiScenario.appointments[index] = updatedAppointment
      return HttpResponse.json(updatedAppointment)
    },
  ),
]

export const server = setupServer(...handlers)
```

**Hoje — reflete o status no detalhe do contrato:**

**Hoje: [src/test/server.ts:660](../src/test/server.ts#L660)–680**

```typescript
          { status: 404 },
        )
      }

      const updatedAppointment = {
        ...apiScenario.appointments[index],
        status:
          payload.status as (typeof apiScenario.appointments)[number]['status'],
        updatedAt: '2026-08-13T16:00:00.000Z',
      }
      apiScenario.appointments[index] = updatedAppointment
      for (const detail of Object.values(apiScenario.packageContractDetails)) {
        detail.appointments = detail.appointments.map((appointment) =>
          appointment.id === id
            ? { ...appointment, status: updatedAppointment.status }
            : appointment,
        )
      }
      return HttpResponse.json(updatedAppointment)
    },
  ),
```

Os oito testes em [src/features/patients/__tests__/patient-package-history.integration.test.tsx:47](../src/features/patients/__tests__/patient-package-history.integration.test.tsx#L47) cobrem: paginação e ordem; detalhe com todos os status e Escape/foco; edição sem perder rascunho; falha e vazio da lista; consulta BASIC sem mutação; troca de paciente sem dados antigos; falha e retry no modal; refetch após PATCH de status; alternância de contratos em 375 px. O arquivo completo está no Apêndice B.

### 4.8. README local

Antes, o README de patients documentava apenas manutenção cadastral e a grade. Hoje lista os dois endpoints, descreve snapshot, paginação de cinco itens, estados remotos, BASIC, modal, cache e limitação do endpoint antigo. A seção foi inserida em [src/features/patients/README.md:78](../src/features/patients/README.md#L78). O README da API recebeu o contrato remoto em [../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/README.md:26](../../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/packageappointment/README.md#L26).

## 5. Verificação executada e limites observados

| Verificação | Resultado registrado na implementação |
| --- | --- |
| Testes focados frontend: histórico | 8/8 aprovados |
| Testes focados frontend: diálogo de contratação | 21/21 aprovados isoladamente |
| ESLint dos arquivos alterados | Aprovado |
| Build frontend | Aprovado; Vite emitiu aviso de chunk acima de 500 kB |
| OpenSpec frontend e backend, --strict | Ambos válidos |
| Testes focados backend, serviço e controller HTTP | Aprovados após o último ajuste de escopo e separação de pacientes |
| Suíte frontend completa | 307 aprovados e 10 falhas em 3 arquivos na execução registrada; duas falhas do teste de AppTopbar reproduzidas isoladamente esperam o botão Novo agendamento |
| Lint global frontend | 18 erros em .github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs, fora dos arquivos alterados |
| Suíte backend completa | 125 aprovados e 2 falhas em ServicePackageControllerIntegrationTest, por expectativa de nomes administrativos diferente do código existente |

Para reproduzir os testes focados, use Node compatível com o frontend, Java 21 e Docker ativo para o Testcontainers do backend. A partir da raiz do frontend:

```bash
npm run test -- src/features/patients/__tests__/patient-package-history.integration.test.tsx --reporter=dot --silent
npm run test -- src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx --reporter=dot --silent
npm run build
openspec validate exibir-pacotes-contratados-no-paciente --strict
cd ../../api-agendamento-smart-api/agendamento-smart-api
./mvnw -Dtest=PackageContractHistoryServiceTest,PackageContractControllerIntegrationTest test
openspec validate exibir-pacotes-contratados-no-paciente --strict
```

Esses resultados estão registrados em [openspec/changes/exibir-pacotes-contratados-no-paciente/tasks.md:32](../openspec/changes/exibir-pacotes-contratados-no-paciente/tasks.md#L32) e [../../api-agendamento-smart-api/agendamento-smart-api/openspec/changes/exibir-pacotes-contratados-no-paciente/tasks.md:20](../../../api-agendamento-smart-api/agendamento-smart-api/openspec/changes/exibir-pacotes-contratados-no-paciente/tasks.md#L20). O resultado da suíte completa não deve ser descrito como verde. O teste de viewport estreita é uma verificação de fluxo em jsdom; não mede overflow visual em navegador real. O novo documento não altera a API, o banco ou o comportamento da UI.

## Apêndice A. Código dos testes novos do backend

Os arquivos seguintes são reproduzidos sem números à esquerda. As duas senhas sintéticas da fixture de integração foram omitidas no bloco abaixo; consulte o arquivo de teste para o texto executável. Caminho e linha indicam o início do arquivo; as explicações dos casos estão nas seções 3.7 e 5.

**Hoje: [../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryServiceTest.java:1](../../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/service/packageappointment/PackageContractHistoryServiceTest.java#L1)**

```java
package com.agendamento.smart.service.packageappointment;

import com.agendamento.smart.controller.exception.DomainException;
import com.agendamento.smart.model.appointment.Appointment;
import com.agendamento.smart.model.appointment.AppointmentStatus;
import com.agendamento.smart.model.clinic.Clinic;
import com.agendamento.smart.model.packageappointment.PackageAppointmentContract;
import com.agendamento.smart.model.patient.Patient;
import com.agendamento.smart.model.serviceoffering.ServiceOffering;
import com.agendamento.smart.model.servicepackage.ServicePackageDefinition;
import com.agendamento.smart.model.unit.ClinicUnit;
import com.agendamento.smart.model.user.User;
import com.agendamento.smart.model.user.UserRole;
import com.agendamento.smart.repository.AppointmentRepository;
import com.agendamento.smart.repository.PackageAppointmentContractRepository;
import com.agendamento.smart.repository.PatientRepository;
import com.agendamento.smart.service.UnitScopeService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PackageContractHistoryServiceTest {
    @Mock private PackageAppointmentContractRepository contractRepository;
    @Mock private AppointmentRepository appointmentRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private UnitScopeService unitScopeService;
    @InjectMocks private PackageContractHistoryService service;

    @Test
    void listUsesAuthorizedPatientAndStableDatabasePagination() {
        Fixture fixture = fixture();
        when(unitScopeService.allowedUnits(fixture.user)).thenReturn(List.of(fixture.unit));
        when(patientRepository.findByIdAndClinicIdWithUnits(fixture.patient.getId(), fixture.clinic.getId()))
                .thenReturn(Optional.of(fixture.patient));
        when(contractRepository.findByClinicIdAndPatientIdAndUnitIdIn(
                eq(fixture.clinic.getId()), eq(fixture.patient.getId()), eq(Set.of(fixture.unit.getId())), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(fixture.contract)));

        var page = service.findAll(fixture.user, fixture.patient.getId(), 1, 5);

        assertThat(page.content()).hasSize(1);
        assertThat(page.content().getFirst().description()).isEqualTo("10-PILATES-2-SEG E SEX-001");
        assertThat(page.content().getFirst().totalSessions()).isEqualTo(10);
        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(contractRepository).findByClinicIdAndPatientIdAndUnitIdIn(
                eq(fixture.clinic.getId()), eq(fixture.patient.getId()), eq(Set.of(fixture.unit.getId())), pageable.capture());
        assertThat(pageable.getValue().getPageNumber()).isEqualTo(1);
        assertThat(pageable.getValue().getPageSize()).isEqualTo(5);
        assertThat(pageable.getValue().getSort().toString()).isEqualTo("createdAt: DESC,id: DESC");
    }

    @Test
    void listRejectsPatientOutsideTheClinicBeforeReadingContracts() {
        Fixture fixture = fixture();
        when(unitScopeService.allowedUnits(fixture.user)).thenReturn(List.of(fixture.unit));
        when(patientRepository.findByIdAndClinicIdWithUnits(fixture.patient.getId(), fixture.clinic.getId()))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findAll(fixture.user, fixture.patient.getId(), 0, 5))
                .isInstanceOfSatisfying(DomainException.class,
                        error -> assertThat(error.getCode()).isEqualTo("TENANT_RESOURCE_NOT_FOUND"));
        verify(contractRepository, never()).findByClinicIdAndPatientIdAndUnitIdIn(any(), any(), any(), any());
    }

    @Test
    void detailUsesCurrentStatusesAndOriginalSequenceAfterReschedule() {
        Fixture fixture = fixture();
        var first = appointment(fixture, 1, "2026-12-29T15:00:00Z", AppointmentStatus.FINALIZADO);
        var second = appointment(fixture, 2, "2026-12-28T15:00:00Z", AppointmentStatus.CANCELADO);
        when(contractRepository.findByIdAndClinicId(fixture.contract.getId(), fixture.clinic.getId()))
                .thenReturn(Optional.of(fixture.contract));
        when(unitScopeService.allowedUnits(fixture.user)).thenReturn(List.of(fixture.unit));
        when(patientRepository.findByIdAndClinicIdWithUnits(fixture.patient.getId(), fixture.clinic.getId()))
                .thenReturn(Optional.of(fixture.patient));
        when(appointmentRepository.findAllByPackageContractIdOrderByStartsAtAsc(fixture.contract.getId()))
                .thenReturn(List.of(second, first));

        var detail = service.findById(fixture.user, fixture.contract.getId());

        assertThat(detail.appointments()).extracting(item -> item.sequence()).containsExactly(1, 2);
        assertThat(detail.appointments()).extracting(item -> item.status())
                .containsExactly(AppointmentStatus.FINALIZADO, AppointmentStatus.CANCELADO);
        assertThat(detail.appointments().getFirst().date().toString()).isEqualTo("2026-12-29");
        assertThat(detail.contract().description()).isEqualTo("10-PILATES-2-SEG E SEX-001");
    }

    @Test
    void detailKeepsHistoricalContractVisibleWhenPatientMovesBetweenAuthorizedUnits() {
        Fixture fixture = fixture();
        ClinicUnit newUnit = new ClinicUnit();
        newUnit.setId(UUID.randomUUID());
        newUnit.setClinic(fixture.clinic);
        fixture.patient.setUnits(new LinkedHashSet<>(Set.of(newUnit)));
        when(contractRepository.findByIdAndClinicId(fixture.contract.getId(), fixture.clinic.getId()))
                .thenReturn(Optional.of(fixture.contract));
        when(unitScopeService.allowedUnits(fixture.user)).thenReturn(List.of(fixture.unit, newUnit));
        when(patientRepository.findByIdAndClinicIdWithUnits(fixture.patient.getId(), fixture.clinic.getId()))
                .thenReturn(Optional.of(fixture.patient));
        when(appointmentRepository.findAllByPackageContractIdOrderByStartsAtAsc(fixture.contract.getId()))
                .thenReturn(List.of());

        var detail = service.findById(fixture.user, fixture.contract.getId());

        assertThat(detail.contract().id()).isEqualTo(fixture.contract.getId());
        assertThat(detail.appointments()).isEmpty();
    }

    @Test
    void detailRejectsAContractFromAnotherUnit() {
        Fixture fixture = fixture();
        ClinicUnit anotherUnit = new ClinicUnit();
        anotherUnit.setId(UUID.randomUUID());
        anotherUnit.setClinic(fixture.clinic);
        fixture.contract.setUnit(anotherUnit);
        when(contractRepository.findByIdAndClinicId(fixture.contract.getId(), fixture.clinic.getId()))
                .thenReturn(Optional.of(fixture.contract));
        when(unitScopeService.allowedUnits(fixture.user)).thenReturn(List.of(fixture.unit));
        when(patientRepository.findByIdAndClinicIdWithUnits(fixture.patient.getId(), fixture.clinic.getId()))
                .thenReturn(Optional.of(fixture.patient));

        assertThatThrownBy(() -> service.findById(fixture.user, fixture.contract.getId()))
                .isInstanceOfSatisfying(DomainException.class,
                        error -> assertThat(error.getCode()).isEqualTo("TENANT_RESOURCE_NOT_FOUND"));
        verify(appointmentRepository, never()).findAllByPackageContractIdOrderByStartsAtAsc(any());
    }

    private Fixture fixture() {
        Clinic clinic = Clinic.builder().id(UUID.randomUUID()).name("Clínica").build();
        ClinicUnit unit = new ClinicUnit();
        unit.setId(UUID.randomUUID());
        unit.setClinic(clinic);
        unit.setName("Matriz");
        unit.setTimeZone("America/Cuiaba");
        User user = User.builder().id(UUID.randomUUID()).clinic(clinic).clinicUnit(unit).role(UserRole.USER).build();
        Patient patient = new Patient();
        patient.setId(UUID.randomUUID());
        patient.setClinic(clinic);
        patient.setUnits(new LinkedHashSet<>(Set.of(unit)));
        ServiceOffering service = new ServiceOffering();
        service.setId(UUID.randomUUID());
        ServicePackageDefinition definition = new ServicePackageDefinition();
        definition.setId(UUID.randomUUID());
        PackageAppointmentContract contract = new PackageAppointmentContract();
        contract.setId(UUID.randomUUID());
        contract.setClinic(clinic);
        contract.setPatient(patient);
        contract.setUnit(unit);
        contract.setService(service);
        contract.setPackageDefinition(definition);
        contract.setCreatedAt(Instant.parse("2026-12-27T12:00:00Z"));
        contract.setSourceDescription("10-PILATES-2-SEG E SEX-001");
        contract.setTotalSessions(10);
        contract.setTotalPrice(new BigDecimal("450.00"));
        return new Fixture(clinic, unit, user, patient, contract);
    }

    private Appointment appointment(Fixture fixture, int sequence, String startsAt, AppointmentStatus status) {
        Appointment appointment = new Appointment();
        appointment.setId(UUID.randomUUID());
        appointment.setPackageContract(fixture.contract);
        appointment.setIdempotencyKey("pkg:" + fixture.contract.getId() + ":" + sequence);
        appointment.setStartsAt(Instant.parse(startsAt));
        appointment.setStatus(status);
        return appointment;
    }

    private record Fixture(Clinic clinic, ClinicUnit unit, User user, Patient patient,
                           PackageAppointmentContract contract) {}
}
```

**Hoje: [../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/packageappointment/PackageContractControllerIntegrationTest.java:1](../../../api-agendamento-smart-api/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/packageappointment/PackageContractControllerIntegrationTest.java#L1)**

```java
package com.agendamento.smart.controller.packageappointment;

import com.agendamento.smart.PostgresIntegrationTestSupport;
import com.agendamento.smart.dtos.clinic.ClinicRegistrationRequest;
import com.agendamento.smart.infra.security.TokenService;
import com.agendamento.smart.model.user.User;
import com.agendamento.smart.repository.UserRepository;
import com.agendamento.smart.service.ClinicOnboardingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PackageContractControllerIntegrationTest extends PostgresIntegrationTestSupport {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate sql;
    @Autowired ClinicOnboardingService onboarding;
    @Autowired UserRepository users;
    @Autowired TokenService tokens;

    @Test
    void listAndDetailUseSnapshotCurrentStatusAndClinicScope() throws Exception {
        var owner = context();
        var outsider = context();
        UUID anotherPatientId = UUID.randomUUID();
        long anotherCode = Math.abs(anotherPatientId.getMostSignificantBits() % 1_000_000_000L) + 1;
        sql.update("INSERT INTO PATIENT (id, code, name, clinic_id) VALUES (?, ?, ?, ?)",
                anotherPatientId, anotherCode, "Outro paciente", owner.clinicId);
        sql.update("INSERT INTO PATIENT_UNIT (patient_id, unit_id) VALUES (?, ?)", anotherPatientId, owner.unitId);
        var anotherPatient = new Context(owner.clinicId, owner.unitId, anotherPatientId, owner.serviceId,
                owner.packageId, owner.admin, owner.attendant);
        UUID anotherContract = contract(anotherPatient, "Pacote de outro paciente", Instant.parse("2026-12-27T12:00:00Z"));
        UUID old = contract(owner, "Pacote antigo", Instant.parse("2026-12-20T12:00:00Z"));
        UUID recent = contract(owner, "Pacote contratado", Instant.parse("2026-12-27T12:00:00Z"));
        UUID tied = contract(owner, "Pacote no mesmo instante", Instant.parse("2026-12-27T12:00:00Z"));
        UUID expectedFirst = sql.queryForObject("SELECT id FROM PACKAGE_CONTRACT WHERE patient_id = ? ORDER BY created_at DESC, id DESC LIMIT 1", UUID.class, owner.patientId);
        UUID expectedSecond = sql.queryForObject("SELECT id FROM PACKAGE_CONTRACT WHERE patient_id = ? ORDER BY created_at DESC, id DESC LIMIT 1 OFFSET 1", UUID.class, owner.patientId);
        if (!expectedFirst.equals(recent) && !expectedFirst.equals(tied)) throw new AssertionError("Desempate inválido");
        appointment(owner, recent, 1, "2026-12-28T12:00:00Z", "AGENDADO");
        appointment(owner, recent, 2, "2026-12-29T12:00:00Z", "CANCELADO");
        sql.update("UPDATE APPOINTMENT SET starts_at = ?, status = ? WHERE package_contract_id = ? AND idempotency_key = ?",
                Timestamp.from(Instant.parse("2026-12-30T12:00:00Z")), "FINALIZADO", recent, "pkg:" + recent + ":1");
        sql.update("UPDATE SERVICE_PACKAGE SET name = ?, description = ?, active = false WHERE id = ?",
                "Pacote renomeado", "Descrição nova", owner.packageId);

        mvc.perform(get("/api/package-contracts").header("Authorization", bearer(owner.admin))
                        .param("patientId", owner.patientId.toString()).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(expectedFirst.toString()))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.last").value(false));
        mvc.perform(get("/api/package-contracts").header("Authorization", bearer(owner.admin))
                        .param("patientId", owner.patientId.toString()).param("page", "1").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(expectedSecond.toString()))
                .andExpect(jsonPath("$.content[0].description").value(
                        expectedSecond.equals(recent) ? "Pacote contratado" : "Pacote no mesmo instante"));
        mvc.perform(get("/api/package-contracts").header("Authorization", bearer(owner.admin))
                        .param("patientId", anotherPatientId.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(anotherContract.toString()))
                .andExpect(jsonPath("$.content[0].patientId").value(anotherPatientId.toString()));
        mvc.perform(get("/api/package-contracts").header("Authorization", bearer(owner.attendant))
                        .param("patientId", owner.patientId.toString()).param("page", "2").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(old.toString()));
        mvc.perform(get("/api/package-contracts").header("Authorization", bearer(outsider.admin))
                        .param("patientId", outsider.patientId.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)))
                .andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/package-contracts/{id}", recent).header("Authorization", bearer(owner.attendant)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contract.description").value("Pacote contratado"))
                .andExpect(jsonPath("$.appointments", hasSize(2)))
                .andExpect(jsonPath("$.appointments[0].sequence").value(1))
                .andExpect(jsonPath("$.appointments[0].date").value("2026-12-30"))
                .andExpect(jsonPath("$.appointments[0].status").value("FINALIZADO"))
                .andExpect(jsonPath("$.appointments[1].sequence").value(2))
                .andExpect(jsonPath("$.appointments[1].status").value("CANCELADO"));
        mvc.perform(get("/api/package-contracts").header("Authorization", bearer(outsider.admin))
                        .param("patientId", owner.patientId.toString()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/package-contracts/{id}", recent).header("Authorization", bearer(outsider.admin)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/package-contracts").header("Authorization", bearer(owner.admin))
                        .param("patientId", owner.patientId.toString()).param("size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PACKAGE_PAGINATION_ERROR"));
        mvc.perform(get("/api/package-appointments/{id}", recent).header("Authorization", bearer(owner.admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contractId").value(recent.toString()));
    }

    private Context context() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        var registration = onboarding.register(new ClinicRegistrationRequest(
                new ClinicRegistrationRequest.ClinicData("Clínica histórico " + suffix),
                new ClinicRegistrationRequest.MatrixUnitData("Matriz " + suffix, "America/Cuiaba"),
                new ClinicRegistrationRequest.InitialProfessionalData("Atendente " + suffix, "attendant-history-" + suffix + "@example.test", "<senha de teste omitida>"),
                new ClinicRegistrationRequest.InitialProfessionalData("Administrativo " + suffix, "admin-history-" + suffix + "@example.test", "<senha de teste omitida>")));
        UUID patient = UUID.randomUUID(), service = UUID.randomUUID(), pack = UUID.randomUUID();
        long code = Math.abs(patient.getMostSignificantBits() % 1_000_000_000L) + 1;
        sql.update("INSERT INTO PATIENT (id, code, name, clinic_id) VALUES (?, ?, ?, ?)", patient, code, "Paciente " + suffix, registration.clinicId());
        sql.update("INSERT INTO PATIENT_UNIT (patient_id, unit_id) VALUES (?, ?)", patient, registration.unitId());
        sql.update("INSERT INTO SERVICE_OFFERING (id, clinic_id, name, duration_minutes, price, capacity) VALUES (?, ?, ?, ?, ?, ?)",
                service, registration.clinicId(), "Pilates " + suffix, 60, 100, 2);
        sql.update("INSERT INTO SERVICE_PACKAGE (id, clinic_id, tenant_id, unit_id, service_id, created_by, name, total_sessions, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                pack, registration.clinicId(), registration.clinicId(), registration.unitId(), service,
                registration.administrative().userId(), "Pacote " + suffix, 10, 500);
        return new Context(registration.clinicId(), registration.unitId(), patient, service, pack,
                users.findById(registration.administrative().userId()).orElseThrow(),
                users.findById(registration.attendant().userId()).orElseThrow());
    }

    private UUID contract(Context c, String description, Instant createdAt) {
        UUID id = UUID.randomUUID();
        sql.update("""
                INSERT INTO PACKAGE_CONTRACT (id, clinic_id, package_id, patient_id, unit_id, service_id,
                total_sessions, total_price, requested_start_date, appointment_time, effective_first_date,
                effective_last_date, idempotency_key, created_by, created_at, source_description)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, c.clinicId, c.packageId, c.patientId, c.unitId, c.serviceId,
                10, 500, LocalDate.of(2026, 12, 28), LocalTime.of(8, 0), LocalDate.of(2026, 12, 28),
                LocalDate.of(2027, 1, 28), "history:" + id, c.admin.getId(), Timestamp.from(createdAt), description);
        return id;
    }

    private void appointment(Context c, UUID contract, int sequence, String start, String status) {
        Instant instant = Instant.parse(start);
        sql.update("""
                INSERT INTO APPOINTMENT (id, patient_id, clinic_id, unit_id, service_id, created_by,
                package_contract_id, starts_at, time_zone, duration_minutes, price, idempotency_key,
                pathology, appointment_date, hours, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]'::jsonb, ?, ?, ?)
                """, UUID.randomUUID(), c.patientId, c.clinicId, c.unitId, c.serviceId, c.admin.getId(),
                contract, Timestamp.from(instant), "America/Cuiaba", 60, 50, "pkg:" + contract + ":" + sequence,
                java.time.LocalDateTime.ofInstant(instant, java.time.ZoneId.of("America/Cuiaba")), LocalTime.of(8, 0), status);
    }

    private String bearer(User user) { return "Bearer " + tokens.generateToken(user); }
    private record Context(UUID clinicId, UUID unitId, UUID patientId, UUID serviceId, UUID packageId,
                           User admin, User attendant) {}
}
```

## Apêndice B. Código integral do teste novo do frontend

O arquivo abaixo exercita a UI com React Testing Library, usuário simulado, RTK Query e MSW. A seção 4.7 explica cada cenário.

**Hoje: [src/features/patients/__tests__/patient-package-history.integration.test.tsx:1](../src/features/patients/__tests__/patient-package-history.integration.test.tsx#L1)**

```tsx
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { appointmentsApi } from '@/features/appointments/api/appointments'
import { renderWithProviders } from '@/test/render'
import { apiScenario } from '@/test/server'
import type {
  PackageContractDetail,
  PackageContractSummary,
} from '../api/package-contracts'
import { Patient } from '../pages/patients-page'

function contract(
  id: string,
  patientId = 'patient-a',
  createdAt = '2026-12-27T12:00:00Z',
): PackageContractSummary {
  return {
    id,
    patientId,
    packageId: `source-${id}`,
    createdAt,
    description: `Pacote ${id}`,
    serviceId: 'service-pilates',
    unitId: 'unit-a',
    unitName: 'Unidade Centro',
    totalSessions: 6,
    totalPrice: '300.00',
  }
}

function detail(item: PackageContractSummary): PackageContractDetail {
  return {
    contract: item,
    appointments: [
      { id: 'session-2', sequence: 2, date: '2027-01-06', time: '08:00:00', status: 'CANCELADO' },
      { id: 'session-1', sequence: 1, date: '2027-01-03', time: '08:00:00', status: 'FINALIZADO' },
      { id: 'session-3', sequence: 3, date: '2027-01-09', time: '08:00:00', status: 'FALTA' },
      { id: 'session-4', sequence: 4, date: '2027-01-12', time: '08:00:00', status: 'REAGENDADO' },
      { id: 'session-5', sequence: 5, date: '2027-01-15', time: '08:00:00', status: 'ATENDENDO' },
    ],
  }
}

describe('histórico de pacotes do paciente', () => {
  it('pagina no detalhe e abre atendimentos com status atual e ordem de sequência', async () => {
    const user = userEvent.setup()
    apiScenario.packageContracts = Array.from({ length: 6 }, (_, index) =>
      contract(`contract-${index + 1}`, 'patient-a', `2026-12-${String(27 - index).padStart(2, '0')}T12:00:00Z`),
    )
    apiScenario.packageContractDetails['contract-6'] = detail(apiScenario.packageContracts[5])
    renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(await within(patientDialog).findByText('Pacote contract-1')).toBeVisible()
    expect(within(patientDialog).getByText('Contratado em 27/12/2026 · Unidade Centro')).toBeVisible()
    expect(within(patientDialog).getAllByText('6 atendimento(s) contratado(s)')).toHaveLength(5)
    expect(within(patientDialog).getByText('6 pacote(s) contratado(s) · Página 1 de 2')).toBeVisible()
    expect(within(patientDialog).queryByText('Pacote contract-6')).not.toBeInTheDocument()

    await user.click(within(patientDialog).getByRole('button', { name: 'Próxima página dos pacotes' }))
    expect(await within(patientDialog).findByText('Pacote contract-6')).toBeVisible()
    await waitFor(() =>
      expect(apiScenario.packageContractQueries.slice(-1)[0]?.get('page')).toBe('1'),
    )
    expect(apiScenario.packageContractQueries.slice(-1)[0]?.get('patientId')).toBe('patient-a')

    const trigger = within(patientDialog).getByRole('button', {
      name: 'Ver atendimentos do pacote Pacote contract-6',
    })
    await user.click(trigger)
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(await within(sessionsDialog).findByText('Atendimento 1 · 03/01/2027 às 08:00')).toBeVisible()
    expect(within(sessionsDialog).getByText('Pacote contract-6')).toBeVisible()
    expect(within(sessionsDialog).getByText('6 atendimento(s) contratado(s)')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Atendida')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Cancelado')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Falta')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Reagendado')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Em atendimento')).toBeVisible()
    expect(apiScenario.packageContractDetailQueries).toContain('contract-6')

    await user.keyboard('{Escape}')
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(within(patientDialog).getByText('Pacote contract-6')).toBeVisible()
  }, 15000)

  it('mantém os campos editados e a página do histórico ao fechar atendimentos', async () => {
    const user = userEvent.setup()
    apiScenario.packageContracts = Array.from({ length: 6 }, (_, index) =>
      contract(`contract-${index + 1}`, 'patient-a', `2026-12-${String(27 - index).padStart(2, '0')}T12:00:00Z`),
    )
    apiScenario.packageContractDetails['contract-6'] = detail(apiScenario.packageContracts[5])
    renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Editar Ana Paciente' }))
    const editDialog = await screen.findByRole('dialog', { name: 'Editar paciente' })
    const name = within(editDialog).getByRole('textbox', { name: 'Nome' })
    await user.clear(name)
    await user.type(name, 'Ana Atualizada')
    await within(editDialog).findByText('Pacote contract-1')
    await user.click(within(editDialog).getByRole('button', { name: 'Próxima página dos pacotes' }))
    const trigger = await within(editDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote contract-6',
    })
    await user.click(trigger)
    await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    await user.keyboard('{Escape}')

    await waitFor(() => expect(trigger).toHaveFocus())
    expect(name).toHaveValue('Ana Atualizada')
    expect(within(editDialog).getByText('6 pacote(s) contratado(s) · Página 2 de 2')).toBeVisible()
    await user.click(within(editDialog).getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() =>
      expect(apiScenario.patientUpdateRequests.slice(-1)[0]?.payload).toEqual({
        name: 'Ana Atualizada',
        unitIds: ['unit-a'],
      }),
    )
  }, 15000)

  it('distingue falha, vazio e acesso BASIC somente no detalhe', async () => {
    const user = userEvent.setup()
    apiScenario.session = {
      ...apiScenario.session,
      user: { ...apiScenario.session.user, role: 'BASIC' },
      activeUnitId: 'unit-a',
    }
    apiScenario.packageContractListErrorStatus = 500
    renderWithProviders(<Patient />, { route: '/paciente' })
    expect(screen.queryByRole('button', { name: 'Editar Ana Paciente' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const dialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(await within(dialog).findByText('Não foi possível carregar os pacotes contratados.')).toBeVisible()
    apiScenario.packageContractListErrorStatus = null
    await user.click(within(dialog).getByRole('button', { name: 'Tentar novamente' }))
    expect(await within(dialog).findByText('Nenhum pacote contratado para este paciente.')).toBeVisible()
    expect(apiScenario.packageContractQueries.slice(-1)[0]?.get('patientId')).toBe('patient-a')
  })

  it('permite ao perfil BASIC consultar atendimentos sem ações de edição', async () => {
    const user = userEvent.setup()
    const item = contract('basic-contract')
    apiScenario.session = {
      ...apiScenario.session,
      user: { ...apiScenario.session.user, role: 'BASIC' },
      activeUnitId: 'unit-a',
    }
    apiScenario.packageContracts = [item]
    apiScenario.packageContractDetails[item.id] = detail(item)
    renderWithProviders(<Patient />, { route: '/paciente' })

    expect(screen.queryByRole('button', { name: 'Editar Ana Paciente' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    await user.click(await within(patientDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote basic-contract',
    }))
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(await within(sessionsDialog).findByText('Status: Atendida')).toBeVisible()
    expect(within(sessionsDialog).queryByRole('button', { name: /editar|salvar|cancelar atendimento/i })).not.toBeInTheDocument()
  })

  it('não mostra histórico do paciente anterior após trocar a seleção', async () => {
    const user = userEvent.setup()
    apiScenario.packageContracts = [
      contract('ana-only'),
      contract('bia-only', 'patient-b'),
    ]
    renderWithProviders(<Patient />, { route: '/paciente' })
    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const anaDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(await within(anaDialog).findByText('Pacote ana-only')).toBeVisible()
    await user.click(within(anaDialog).getByRole('button', { name: 'Fechar detalhe do paciente' }))
    await user.click(screen.getByRole('button', { name: 'Detalhes de Bia Paciente' }))
    const biaDialog = await screen.findByRole('dialog', { name: 'Bia Paciente' })
    expect(await within(biaDialog).findByText('Pacote bia-only')).toBeVisible()
    expect(within(biaDialog).queryByText('Pacote ana-only')).not.toBeInTheDocument()
    expect(apiScenario.packageContractQueries.slice(-1)[0]?.get('patientId')).toBe('patient-b')
  })

  it('mostra carregamento e permite recuperar a falha do modal de atendimentos', async () => {
    const user = userEvent.setup()
    const item = contract('contract-error')
    apiScenario.packageContracts = [item]
    apiScenario.packageContractDetails[item.id] = detail(item)
    apiScenario.packageContractDelayMs = 80
    apiScenario.packageContractDetailErrorStatus = 500
    renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(within(patientDialog).getByText('Carregando pacotes contratados...')).toBeVisible()
    const trigger = await within(patientDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote contract-error',
    })
    await user.click(trigger)
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(await within(sessionsDialog).findByText('Não foi possível carregar os atendimentos deste pacote.')).toBeVisible()
    apiScenario.packageContractDetailErrorStatus = null
    await user.click(within(sessionsDialog).getByRole('button', { name: 'Tentar novamente' }))
    expect(await within(sessionsDialog).findByText('Status: Atendida')).toBeVisible()
    expect(apiScenario.packageContractDetailQueries).toEqual(['contract-error', 'contract-error'])
  })

  it('recarrega o status do atendimento após a mutação existente', async () => {
    const user = userEvent.setup()
    const item = contract('contract-status')
    const current = detail(item)
    current.appointments = [{
      id: 'session-1', sequence: 1, date: '2027-01-03', time: '08:00:00', status: 'AGENDADO',
    }]
    apiScenario.packageContracts = [item]
    apiScenario.packageContractDetails[item.id] = current
    apiScenario.appointments = [{ ...apiScenario.createdAppointment, id: 'session-1', status: 'AGENDADO' }]
    const { store } = renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    await user.click(await within(patientDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote contract-status',
    }))
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(await within(sessionsDialog).findByText('Status: Aguardando atendimento')).toBeVisible()

    await act(async () => {
      await store.dispatch(appointmentsApi.endpoints.updateAppointmentStatus.initiate({
        id: 'session-1', status: 'CANCELADO',
      })).unwrap()
    })

    expect(await within(sessionsDialog).findByText('Status: Cancelado')).toBeVisible()
    expect(apiScenario.packageContractDetailQueries).toEqual(['contract-status', 'contract-status'])
    expect(apiScenario.packageContractQueries).toHaveLength(2)
  })

  it('mantém o rascunho em tela estreita ao alternar contratos da mesma página', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 })
    try {
      const user = userEvent.setup()
      apiScenario.packageContracts = Array.from({ length: 7 }, (_, index) =>
        contract(`contract-${index + 1}`, 'patient-a', `2026-12-${String(27 - index).padStart(2, '0')}T12:00:00Z`),
      )
      apiScenario.packageContractDetails['contract-6'] = detail(apiScenario.packageContracts[5])
      apiScenario.packageContractDetails['contract-7'] = detail(apiScenario.packageContracts[6])
      renderWithProviders(<Patient />, { route: '/paciente' })

      await user.click(await screen.findByRole('button', { name: 'Editar Ana Paciente' }))
      const editDialog = await screen.findByRole('dialog', { name: 'Editar paciente' })
      const name = within(editDialog).getByRole('textbox', { name: 'Nome' })
      await user.clear(name)
      await user.type(name, 'Ana em edição')
      await within(editDialog).findByText('Pacote contract-1')
      await user.click(within(editDialog).getByRole('button', { name: 'Próxima página dos pacotes' }))
      const firstTrigger = await within(editDialog).findByRole('button', {
        name: 'Ver atendimentos do pacote Pacote contract-6',
      })
      await user.click(firstTrigger)
      await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
      await user.keyboard('{Escape}')
      await waitFor(() => expect(firstTrigger).toHaveFocus())

      const secondTrigger = within(editDialog).getByRole('button', {
        name: 'Ver atendimentos do pacote Pacote contract-7',
      })
      await user.click(secondTrigger)
      expect(await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })).toHaveTextContent('Pacote contract-7')
      await user.keyboard('{Escape}')
      await waitFor(() => expect(secondTrigger).toHaveFocus())
      expect(within(editDialog).getByText('7 pacote(s) contratado(s) · Página 2 de 2')).toBeVisible()
      expect(name).toHaveValue('Ana em edição')
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
    }
  })
})
```

