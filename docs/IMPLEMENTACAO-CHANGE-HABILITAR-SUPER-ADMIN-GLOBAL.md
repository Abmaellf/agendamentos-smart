# Implementação da Change `habilitar-super-admin-global`

## 1. Objetivo

Este documento descreve, como um guia de implementação para desenvolvedores, tudo o que foi criado para habilitar o acesso administrativo global da plataforma:

- login exclusivo em `/platform/sign-in`;
- sessão e perfil `SUPER_ADMIN_GLOBAL` sem clínica ou unidade;
- rota protegida `/platform/clinic-settings`;
- consulta das clínicas e da ocupação de usuários `USER` ativos;
- alteração persistida do limite de usuários por clínica;
- isolamento entre rotas globais e rotas de clínica;
- migration de banco para permitir a nova identidade;
- provisionamento seguro da primeira conta global;
- testes de frontend, backend, banco e autorização.

A implementação está dividida em dois repositórios:

| Camada | Diretório | Responsabilidade |
|---|---|---|
| Frontend | `agendamento-smart-web/agendamentos-smart` | Rotas, login, tela de configuração, guards, estado RTK Query e testes de interface |
| Backend | `api-agendamento-smart-api/agendamento-smart-api` | Role, autenticação, sessão, autorização, migration, endpoints e regra de cota |

A regra definitiva permanece no backend. O frontend apenas apresenta e envia valores; não é uma camada de autorização.

## 2. Pré-requisitos e ordem de execução

1. Aplicar a migration do backend antes de iniciar a API com contas globais.
2. Configurar o provisionamento administrativo por segredo de execução, sem colocar senha em migration ou código versionado.
3. Iniciar a API com as origens permitidas para o frontend.
4. Configurar `VITE_API_URL` no frontend.
5. Acessar `/platform/sign-in` usando a conta provisionada.
6. Alterar a cota em `/platform/clinic-settings`.
7. Confirmar a resposta em `/api/users` para uma conta `ADMIN` da clínica.

## 3. Artefatos OpenSpec

### Frontend

Os artefatos foram criados em:

`openspec/changes/habilitar-super-admin-global/`

Arquivos principais:

- `proposal.md`: escopo, impacto e decisões aprovadas;
- `design.md`: arquitetura, segurança, sessão e fluxo de dados;
- `tasks.md`: checklist de implementação e evidências;
- `specs/platform-global-access/spec.md`: entrada e fronteira global;
- `specs/platform-clinic-settings/spec.md`: consulta e alteração da cota;
- `specs/access-session-baseline/spec.md`: contrato de sessão;
- `specs/global-clinic-settings-preview/spec.md`: substituição da prévia mockada.

### Backend

O backend possui uma change coordenada no mesmo identificador:

`api-agendamento-smart/agendamento-smart-api/openspec/changes/habilitar-super-admin-global/`

Essa duplicação é intencional: o frontend documenta a experiência e o contrato consumido; o backend documenta a segurança, persistência e regra de negócio.

Validação executada nos dois repositórios:

```bash
openspec validate habilitar-super-admin-global --strict
```

Resultado: change válida. O aviso restante informa que uma spec de sessão predecessora ainda não foi arquivada; por isso esta change não deve ser arquivada antes das predecessoras.

## 4. Modelo de acesso final

Existem três perfis relevantes no fluxo:

| Papel na API | Papel no perfil frontend | Escopo |
|---|---|---|
| `ADMIN` | `ADMIN` | Uma clínica e suas unidades |
| `USER` | `BASIC` | Operação permitida dentro da clínica |
| `SUPER_ADMIN_GLOBAL` | `SUPER_ADMIN_GLOBAL` | Configurações globais da plataforma, sem tenant |

O administrador global não possui `clinic_id` nem `clinic_unit_id`. Isso não significa que ele possa operar endpoints de clínica: as rotas continuam separadas por autoridade.

## 5. Backend: migration e modelo de dados

### 5.1 Migration `V020`

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/resources/db/migration/V020__add_global_admin_role.sql:1-11`

Antes, a tabela `USERS` aceitava somente os papéis existentes e exigia clínica/unidade para todos os registros. A alteração precisava liberar nulidade apenas para o administrador global, sem enfraquecer os vínculos das contas tenant.

Antes — restrição conceitual:

```sql
CHECK (role IN ('ADMIN', 'USER'))
clinic_id      NOT NULL
clinic_unit_id NOT NULL
```

Depois — migration implementada:

```sql
ALTER TABLE USERS
    DROP CONSTRAINT chk_users_role,
    ALTER COLUMN clinic_id DROP NOT NULL,
    ALTER COLUMN clinic_unit_id DROP NOT NULL;

ALTER TABLE USERS
    ADD CONSTRAINT chk_users_role CHECK (
        role IN ('ADMIN', 'USER', 'SUPER_ADMIN_GLOBAL')
    ),
    ADD CONSTRAINT chk_global_user_tenant CHECK (
        (role = 'SUPER_ADMIN_GLOBAL'
            AND clinic_id IS NULL
            AND clinic_unit_id IS NULL)
        OR
        (role IN ('ADMIN', 'USER')
            AND clinic_id IS NOT NULL
            AND clinic_unit_id IS NOT NULL)
    );
```

O primeiro `ALTER TABLE` remove a obrigatoriedade física geral. O segundo recoloca a regra de negócio no banco:

- global: clínica e unidade obrigatoriamente nulas;
- `ADMIN` e `USER`: clínica e unidade obrigatoriamente preenchidas;
- qualquer valor de role fora da lista é rejeitado.

A migration foi aplicada durante os testes com PostgreSQL Testcontainers até a versão `v020`.

### 5.2 Enum de role

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/model/user/UserRole.java:3-6`

Antes:

```java
public enum UserRole {
    ADMIN("admin"),
    USER("user");
}
```

Depois:

```java
public enum UserRole {
    ADMIN("admin"),
    USER("user"),
    SUPER_ADMIN_GLOBAL("super_admin_global");
}
```

O valor persistido continua sendo controlado por `@Enumerated(EnumType.STRING)` na entidade `User`.

### 5.3 Entidade `User`: vínculos opcionais e validação cruzada

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/model/user/User.java:37-73`

As associações JPA continuam sendo carregadas normalmente, mas agora aceitam `null` para a conta global. A validação `@PrePersist` e `@PreUpdate` garante uma segunda camada antes do banco:

```java
@PrePersist
@PreUpdate
private void validateClinicUnit() {
    if (role == UserRole.SUPER_ADMIN_GLOBAL) {
        if (clinic != null || clinicUnit != null) {
            throw new IllegalStateException(
                "O administrador global não pode possuir clínica ou unidade");
        }
        return;
    }

    if (clinic == null || clinicUnit == null) {
        throw new IllegalStateException(
            "Usuários de clínica devem possuir clínica e unidade");
    }

    if (!clinic.getId().equals(clinicUnit.getClinic().getId())) {
        throw new IllegalStateException(
            "A unidade do usuário deve pertencer à sua clínica");
    }
}
```

Antes, uma conta sem clínica não era um estado válido. Hoje, somente `SUPER_ADMIN_GLOBAL` pode existir sem tenant, e uma unidade de outra clínica continua sendo rejeitada.

### 5.4 Authorities Spring Security

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/model/user/User.java:65-73`

Antes, `ADMIN` recebia `ROLE_ADMIN` e `ROLE_USER`, enquanto qualquer outro usuário recebia `ROLE_USER`. Isso faria o novo papel cair no caminho de usuário comum.

Depois:

```java
@Override
public Collection<? extends GrantedAuthority> getAuthorities() {
    if (role == UserRole.SUPER_ADMIN_GLOBAL) {
        return List.of(
            new SimpleGrantedAuthority("ROLE_SUPER_ADMIN_GLOBAL"));
    }

    if (role == UserRole.ADMIN) {
        return List.of(
            new SimpleGrantedAuthority("ROLE_ADMIN"),
            new SimpleGrantedAuthority("ROLE_USER"));
    }

    return List.of(new SimpleGrantedAuthority("ROLE_USER"));
}
```

O global não recebe `ROLE_ADMIN` nem `ROLE_USER`. Essa decisão impede que ele seja aceito acidentalmente nas rotas tenant.

## 6. Backend: provisionamento seguro da primeira conta

Arquivo novo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/service/PlatformAdminBootstrap.java:1-45`

O provisionamento é executado como `ApplicationRunner`. As propriedades são lidas em runtime:

```properties
platform.admin.bootstrap.login=admin-platform@example.com
platform.admin.bootstrap.password=<segredo-fornecido-no-ambiente>
```

O código principal é:

```java
@Value("${platform.admin.bootstrap.login:}")
private String login;

@Value("${platform.admin.bootstrap.password:}")
private String password;

@Override
@Transactional
public void run(ApplicationArguments args) {
    if (login == null || login.isBlank()
            || password == null || password.isBlank()) {
        return;
    }

    User existing = (User) userRepository.findByLogin(login.trim());
    if (existing != null) {
        if (existing.getRole() != UserRole.SUPER_ADMIN_GLOBAL) {
            throw new IllegalStateException(
                "O login de bootstrap já pertence a uma conta de clínica");
        }
        return;
    }

    userRepository.save(User.builder()
        .login(login.trim().toLowerCase(Locale.ROOT))
        .password(passwordEncoder.encode(password))
        .role(UserRole.SUPER_ADMIN_GLOBAL)
        .active(true)
        .build());
}
```

Comportamento:

1. Sem as propriedades, nada é criado.
2. Se o login já for global, a execução é idempotente.
3. Se o login pertencer a uma conta de clínica, a inicialização falha para evitar alteração silenciosa de identidade.
4. A senha nunca é registrada em log, migration ou arquivo de código.
5. A senha é armazenada com o `PasswordEncoder` configurado pela aplicação.

## 7. Backend: login global e contrato de sessão

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/auth/AuthenticationController.java:72-108`

### 7.1 Login tenant existente

Antes, qualquer conta autenticada pelo `POST /auth/login` seguia para a criação de cookies. Agora a rota explicitamente rejeita o global:

```java
User user = (User) auth.getPrincipal();
if (user.getRole() == UserRole.SUPER_ADMIN_GLOBAL) {
    return ResponseEntity.status(403).build();
}
```

Isso evita misturar a entrada de clínica com a entrada administrativa global.

### 7.2 Novo endpoint `POST /auth/platform/login`

Implementação:

```java
@PostMapping("/platform/login")
public ResponseEntity<LoginResponseDTO> platformLogin(
        @RequestBody @Valid AuthenticationDTO data,
        HttpServletResponse response) {
    var auth = authenticationManager.authenticate(
        new UsernamePasswordAuthenticationToken(
            data.login(), data.password()));

    User user = (User) auth.getPrincipal();
    if (user.getRole() != UserRole.SUPER_ADMIN_GLOBAL) {
        return ResponseEntity.status(403).build();
    }

    AuthSessionService.SessionTokens tokens = authSessionService.create(user);
    addSessionCookies(response, tokens);
    return ResponseEntity.ok(new LoginResponseDTO(
        new UserLoginResponse(
            user.getId(), user.getLogin(), user.getRole(), null, null)));
}
```

A sessão usa o mesmo mecanismo de cookies de acesso e refresh já existente. A diferença é o contrato: `clinicId` e `activeUnitId` são `null`.

### 7.3 `/auth/me`

O método existente continua sendo reutilizado, mas `UserService` passa a tratar o global antes de tentar buscar a unidade.

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/service/UserService.java:42-73`

Antes, o método sempre exigia `user.getClinicUnit()` e comparava a unidade com a clínica. Isso era correto para tenant, mas inválido para o novo usuário.

Depois:

```java
User user = currentUserService(authentication);

if (user.getRole() == UserRole.SUPER_ADMIN_GLOBAL) {
    return new UserProfileResponse(
        user.getId(),
        user.getLogin(),
        user.getUsername(),
        user.getLogin(),
        "SUPER_ADMIN_GLOBAL",
        null,
        null,
        null,
        null,
        null);
}
```

Para contas tenant, a regra anterior permanece: `USER` vira `BASIC`, `ADMIN` permanece `ADMIN`, e a unidade deve pertencer à clínica da sessão.

## 8. Backend: fronteira de autorização

### 8.1 Security filter chain

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/infra/security/SecurityConfiguration.java:35-58`

Antes, o fallback era apenas `.anyRequest().authenticated()`. Isso permitia autenticação sem declarar quais papéis poderiam acessar cada família.

Depois:

```java
.authorizeHttpRequests(authorize -> authorize
    .requestMatchers(HttpMethod.POST, "/auth/login").permitAll()
    .requestMatchers(HttpMethod.POST, "/auth/platform/login").permitAll()
    .requestMatchers(HttpMethod.POST, "/auth/refresh").permitAll()
    .requestMatchers(HttpMethod.POST, "/auth/logout").permitAll()
    .requestMatchers(HttpMethod.GET, "/auth/me")
        .hasAnyRole("ADMIN", "USER", "SUPER_ADMIN_GLOBAL")
    .requestMatchers("/api/platform/**")
        .hasRole("SUPER_ADMIN_GLOBAL")
    .anyRequest().hasAnyRole("ADMIN", "USER"))
```

Resultado:

- `/api/platform/**`: somente global;
- endpoints tenant: somente `ADMIN` ou `USER`;
- `/auth/me`: os três perfis;
- login, refresh e logout: públicos no nível de autenticação, com validação de papel dentro dos controllers quando necessário.

### 8.2 Filtro JWT/cookies

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/infra/security/SecurityFilter.java`

O filtro foi ajustado para deixar `POST /auth/platform/login` passar sem exigir token prévio, da mesma forma que o login tradicional. Depois do login, o filtro carrega o usuário pelo token e utiliza `User.getAuthorities()`, portanto a autoridade global é aplicada sem lógica duplicada.

### 8.3 Proteção no controller global

Arquivo novo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/platform/PlatformClinicSettingsController.java:22-48`

Além da regra na cadeia, o controller possui proteção de método:

```java
@RestController
@RequestMapping("/api/platform/clinics")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN_GLOBAL')")
public class PlatformClinicSettingsController {
```

A autorização é repetida na fronteira do recurso para evitar que uma alteração futura na configuração global de rotas remova acidentalmente a proteção.

## 9. Backend: endpoints de configuração de clínica

### 9.1 DTO de resposta

Arquivo novo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/platform/PlatformClinicResponse.java:1-5`

```java
public record PlatformClinicResponse(
        UUID id,
        String name,
        long activeCount,
        int maxActiveUsers) {}
```

O contrato expõe somente dados necessários para a configuração. Não são retornados pacientes, agenda ou outros dados tenant.

### 9.2 DTO de atualização

Arquivo novo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/dtos/platform/UpdatePlatformClinicSettingsRequest.java:1-6`

```java
public record UpdatePlatformClinicSettingsRequest(
        @NotNull @Positive Integer maxActiveUsers) {}
```

`@NotNull` rejeita ausência do campo e `@Positive` rejeita zero e números negativos. O tipo `Integer` também impede frações no JSON.

### 9.3 Repositório de clínicas

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/repository/ClinicRepository.java:15-22`

Foi adicionada a busca por nome e mantido o lock pessimista:

```java
List<Clinic> findAllByNameContainingIgnoreCaseOrderByNameAsc(String name);

@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select c from Clinic c where c.id = :id")
Optional<Clinic> findByIdForUpdate(@Param("id") UUID id);
```

### 9.4 Serviço de configuração

Arquivo novo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/service/PlatformClinicSettingsService.java:24-48`

Consulta:

```java
@Transactional(readOnly = true)
public List<PlatformClinicResponse> list(String search) {
    List<Clinic> clinics = search == null || search.isBlank()
        ? clinicRepository.findAll(Sort.by("name").ascending())
        : clinicRepository
            .findAllByNameContainingIgnoreCaseOrderByNameAsc(search.trim());

    return clinics.stream().map(this::toResponse).toList();
}
```

Atualização:

```java
@Transactional
public PlatformClinicResponse update(UUID clinicId, int maxActiveUsers) {
    if (maxActiveUsers <= 0) {
        throw new DomainException(
            "INVALID_USER_LIMIT",
            "O limite deve ser maior que zero.",
            HttpStatus.BAD_REQUEST);
    }

    Clinic clinic = clinicRepository.findByIdForUpdate(clinicId)
        .orElseThrow(DomainException::tenantResourceNotFound);

    clinic.setMaxActiveUsers(maxActiveUsers);
    return toResponse(clinicRepository.saveAndFlush(clinic));
}
```

Mapeamento da ocupação:

```java
private PlatformClinicResponse toResponse(Clinic clinic) {
    return new PlatformClinicResponse(
        clinic.getId(),
        clinic.getName(),
        userRepository.countByClinicIdAndRoleAndActiveTrue(
            clinic.getId(), UserRole.USER),
        clinic.getMaxActiveUsers());
}
```

O `activeCount` conta apenas `UserRole.USER` com `active = true`. `ADMIN` não ocupa a cota.

### 9.5 Controller HTTP e validação de Origin

Arquivo:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/controller/platform/PlatformClinicSettingsController.java:27-48`

Endpoints:

```java
@GetMapping
public List<PlatformClinicResponse> list(
        @RequestParam(required = false) String search) {
    return service.list(search);
}

@PatchMapping("/{clinicId}/settings")
public PlatformClinicResponse update(
        @PathVariable UUID clinicId,
        @Valid @RequestBody UpdatePlatformClinicSettingsRequest request,
        HttpServletRequest servletRequest) {
    String origin = servletRequest.getHeader("Origin");
    if (origin == null || !ALLOWED_ORIGINS.contains(origin)) {
        throw new AccessDeniedException("Origem não autorizada");
    }
    return service.update(clinicId, request.maxActiveUsers());
}
```

Origens permitidas:

```java
private static final Set<String> ALLOWED_ORIGINS = Set.of(
    "https://agendamentos-smart.vercel.app",
    "https://compromiz.com.br",
    "http://localhost:3000",
    "http://localhost:5173");
```

A alteração exige `Origin` presente e pertencente à lista. Uma origem ausente ou desconhecida recebe `403` antes da alteração.

## 10. Regra de cota e concorrência

O serviço existente de capacidade foi reaproveitado para criação e reativação:

`api-agendamento-smart/agendamento-smart-api/src/main/java/com/agendamento/smart/service/UserCapacityService.java`

Ele bloqueia a linha da clínica com `findByIdForUpdate`, conta `USER` ativos e rejeita novas contas quando:

```java
if (activeCount(clinicId) >= clinic.getMaxActiveUsers()) {
    throw new DomainException(
        "USER_LIMIT_REACHED",
        "A clínica atingiu o limite de usuários básicos ativos.",
        HttpStatus.CONFLICT);
}
```

A atualização global também bloqueia a mesma linha. Assim, atualização de limite e criação/reativação usam o mesmo recurso de lock e o banco serializa as operações concorrentes.

Reduzir a cota não desativa usuários existentes. Apenas impede novas criações ou reativações enquanto a ocupação estiver acima do novo limite.

## 11. Frontend: tipagem do perfil global

Arquivo:

`agendamento-smart-web/agendamentos-smart/src/@types/profile.ts:1-16`

Antes:

```ts
role: string
clinic: {
  id: string
  code: number
  name: string
  createdAt: string
}
```

Depois:

```ts
role: 'ADMIN' | 'BASIC' | 'SUPER_ADMIN_GLOBAL' | string
clinic?: {
  id: string
  code: number
  name: string
  createdAt: string
}
tenantId?: string | null
activeUnitId?: string | null
```

A clínica passou a ser opcional porque o perfil global não possui tenant. Os campos de tenant e unidade foram explicitados como anuláveis para evitar que componentes assumam dados inexistentes.

## 12. Frontend: entrada e redirecionamento

### 12.1 Rota `/platform/sign-in`

Arquivo:

`agendamento-smart-web/agendamentos-smart/src/Router.tsx:8-31`

Antes, o `AuthLayout` possuía somente o login de clínica:

```tsx
<Route path="/sign-in" element={<SignIn />} />
```

Depois:

```tsx
<Route path="/sign-in" element={<SignIn />} />
<Route path="/platform/sign-in" element={<PlatformSignIn />} />
```

As duas entradas compartilham layout visual, mas usam endpoints diferentes.

### 12.2 Primeiro redirecionamento

Arquivo:

`agendamento-smart-web/agendamentos-smart/src/api/firstScreen/first-screen.tsx:3-25`

Antes, qualquer sessão válida navegava para `/appointments`.

Depois, o perfil é lido e o papel define a entrada:

```tsx
requestWithSession<GetProfileResponse>({
  url: '/auth/me',
  method: 'GET',
}).then((response) => {
  if (active) {
    const role = response.data?.role
    navigate(
      role === 'SUPER_ADMIN_GLOBAL'
        ? '/platform/clinic-settings'
        : '/appointments',
      { replace: true },
    )
  }
})
```

O redirecionamento só ocorre depois da confirmação do perfil pelo backend.

### 12.3 Login visual da plataforma

Arquivo novo:

`agendamento-smart-web/agendamentos-smart/src/page/auth/platform-sign-in.tsx:13-46`

O submit usa a mutation global:

```tsx
async function submit(data: SignInFormValues) {
  try {
    await authenticate(data).unwrap()
    navigate('/platform/clinic-settings', { replace: true })
    toast.success('Acesso global conectado')
  } catch {
    toast.error('Credenciais globais inválidas')
  }
}
```

A tela deixa explícito o papel esperado e não oferece cadastro de clínica.

## 13. Frontend: cliente HTTP RTK Query

### 13.1 Login global

Arquivo novo:

`agendamento-smart-web/agendamentos-smart/src/api/platform-sign-in.ts:1-12`

```ts
export const platformSignInApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    platformSignIn: builder.mutation<SignInResponse, SignInBody>({
      query: (data) => ({
        url: '/auth/platform/login',
        method: 'POST',
        data,
      }),
    }),
  }),
})
```

### 13.2 Clínicas e cota

Arquivo novo:

`agendamento-smart-web/agendamentos-smart/src/api/platform-clinics.ts:3-32`

Tipos:

```ts
export interface PlatformClinic {
  id: string
  name: string
  activeCount: number
  maxActiveUsers: number
}

export interface UpdatePlatformClinicSettingsInput {
  clinicId: string
  maxActiveUsers: number
}
```

Consulta:

```ts
getPlatformClinics: builder.query<PlatformClinic[], { search?: string } | void>({
  query: (params) => ({
    url: '/api/platform/clinics',
    params,
  }),
  providesTags: ['PlatformClinic'],
}),
```

Mutation:

```ts
updatePlatformClinicSettings: builder.mutation<
  PlatformClinic,
  UpdatePlatformClinicSettingsInput
>({
  query: ({ clinicId, maxActiveUsers }) => ({
    url: `/api/platform/clinics/${clinicId}/settings`,
    method: 'PATCH',
    data: { maxActiveUsers },
  }),
  invalidatesTags: ['PlatformClinic'],
}),
```

Arquivo:

`agendamento-smart-web/agendamentos-smart/src/lib/base-api.ts:4-18`

Foi adicionado o tag type `PlatformClinic` ao `baseApi`, permitindo invalidar a lista depois do salvamento e buscar o valor persistido novamente.

## 14. Frontend: tela `/platform/clinic-settings`

Arquivo:

`agendamento-smart-web/agendamentos-smart/src/features/platform/pages/global-clinic-settings-preview-page.tsx:1-41`

### Antes: prévia sem persistência

```tsx
const [clinic, setClinic] = useState('')
const [limit, setLimit] = useState('2')

<PageHeader
  title="Configuração global da clínica"
  description="Prévia para o futuro SUPER ADMIN GLOBAL. Nenhuma alteração é salva nesta etapa."
/>
```

O componente antigo possuía campos mockados e avisava que nada era salvo.

### Depois: consulta e mutation reais

```tsx
const [search, setSearch] = useState('')
const [selectedId, setSelectedId] = useState('')
const [limit, setLimit] = useState('')

const clinicsQuery = useGetPlatformClinicsQuery({
  search: search || undefined,
})
const [updateSettings, updateState] =
  useUpdatePlatformClinicSettingsMutation()

const clinics = clinicsQuery.data ?? []
const selected = useMemo(
  () => clinics.find((clinic) => clinic.id === selectedId),
  [clinics, selectedId],
)
```

Seleção da clínica:

```tsx
function selectClinic(id: string) {
  setSelectedId(id)
  const clinic = clinics.find((item) => item.id === id)
  setLimit(clinic ? String(clinic.maxActiveUsers) : '')
}
```

Salvamento:

```tsx
async function save() {
  if (
    !selected
    || !Number.isInteger(Number(limit))
    || Number(limit) <= 0
  ) {
    return
  }

  await updateSettings({
    clinicId: selected.id,
    maxActiveUsers: Number(limit),
  }).unwrap()
}
```

Estados renderizados:

- carregamento: `Carregando clínicas…`;
- erro: `Não foi possível carregar as clínicas. Tente novamente.`;
- busca vazia: `Nenhuma clínica encontrada.`;
- seleção: ocupação atual e limite efetivo;
- mutation em andamento: botão desabilitado;
- erro no salvamento: mensagem de falha;
- limite inválido: botão desabilitado para zero, negativo ou fracionário.

O texto informa que contas existentes são preservadas quando a cota diminui.

## 15. Frontend: navegação e sessão expirada

### 15.1 Sidebar

Arquivo:

`agendamento-smart-web/agendamentos-smart/src/components/AppSidebar/index.tsx:180-187`

Foi adicionada a filtragem antecipada:

```tsx
if (
  confirmedRole === 'SUPER_ADMIN_GLOBAL'
  && (!('roles' in item)
      || !item.roles?.includes('SUPER_ADMIN_GLOBAL'))
) {
  return null
}
```

Com isso, a identidade global não recebe links tenant por acidente. Os itens que não declararem explicitamente o papel global também são ocultados.

### 15.2 Expiração

Arquivo:

`agendamento-smart-web/agendamentos-smart/src/components/session-expired-redirect.tsx:1-30`

Antes, qualquer expiração levava a `/sign-in`. Depois, o destino depende do caminho atual:

```tsx
const location = useLocation()

navigate(
  location.pathname.startsWith('/platform/')
    ? '/platform/sign-in'
    : '/sign-in',
  { replace: true },
)
```

Isso evita enviar um administrador global para o formulário de login de clínica.

## 16. Testes criados e atualizados

### Frontend

Arquivos atualizados:

- `src/api/firstScreen/first-screen.test.tsx`: sessão global redirecionada para `/platform/clinic-settings`;
- `src/page/auth/__tests__/sign-in.test.tsx`: sucesso e erro no login global;
- `src/components/__tests__/role-gated-routes.test.tsx`: bloqueios de papel, menu global e mutation de cota.

Comandos executados:

```bash
npm run lint
npm run build
npm run test -- --run \
  src/page/auth/__tests__/sign-in.test.tsx \
  src/api/firstScreen/first-screen.test.tsx \
  src/components/__tests__/role-gated-routes.test.tsx
```

Resultado: lint e build aprovados; testes direcionados aprovados.

### Backend

Arquivo novo:

`api-agendamento-smart/agendamento-smart-api/src/test/java/com/agendamento/smart/controller/platform/PlatformClinicSettingsControllerIntegrationTest.java:23-90`

O teste cobre:

1. criação de uma clínica descartável;
2. criação de um `SUPER_ADMIN_GLOBAL` sem clínica;
3. login em `/auth/platform/login`;
4. retorno do role global e ausência de `clinicId`;
5. leitura de `/api/platform/clinics`;
6. contagem somente de `USER` ativos;
7. rejeição de PATCH sem `Origin`;
8. atualização com origem `http://localhost:3000`;
9. reflexo do limite em `/api/users`;
10. negação de `/api/platform/clinics` para administrador tenant;
11. negação de `/api/appointments` para administrador global.

Comandos executados:

```bash
./mvnw -q test
./mvnw -q -Dtest=PlatformClinicSettingsControllerIntegrationTest test
```

Resultado: suíte completa e teste específico aprovados usando PostgreSQL Testcontainers, com aplicação das migrations até `V020`.

## 17. Documentação de módulos atualizada

Frontend:

- `src/README.md`;
- `src/api/README.md`;
- `src/api/firstScreen/README.md`;
- `src/page/auth/README.md`;
- `src/features/platform/README.md`.

Backend:

- `src/main/java/com/agendamento/smart/controller/auth/README.md`;
- `src/main/resources/db/migration/README.md`.

Esses READMEs registram as rotas, os papéis, o login global, o provisionamento, a migration e a semântica da cota.

## 18. Operação manual completa

### 18.1 Provisionar a conta

Defina as propriedades fora do repositório, por exemplo em variáveis de ambiente ou configuração segura da implantação:

```bash
PLATFORM_ADMIN_LOGIN='admin-platform@example.com'
PLATFORM_ADMIN_PASSWORD='<senha-forte-fornecida-no-segredo>'
```

Mapeie esses valores para:

```properties
platform.admin.bootstrap.login=${PLATFORM_ADMIN_LOGIN:}
platform.admin.bootstrap.password=${PLATFORM_ADMIN_PASSWORD:}
```

Nunca registre a senha em migration, seed versionado, README ou log.

### 18.2 Login

Abra:

`/platform/sign-in`

O frontend chama:

```http
POST /auth/platform/login
Content-Type: application/json

{
  "login": "admin-platform@example.com",
  "password": "<senha>"
}
```

Uma resposta bem-sucedida cria os cookies de sessão e retorna:

```json
{
  "user": {
    "id": "...",
    "login": "admin-platform@example.com",
    "role": "SUPER_ADMIN_GLOBAL",
    "clinicId": null,
    "activeUnitId": null
  }
}
```

### 18.3 Consultar clínicas

```http
GET /api/platform/clinics?search=nome
```

Resposta:

```json
[
  {
    "id": "...",
    "name": "Clínica global",
    "activeCount": 3,
    "maxActiveUsers": 5
  }
]
```

### 18.4 Atualizar a cota

```http
PATCH /api/platform/clinics/{clinicId}/settings
Origin: https://agendamentos-smart.vercel.app
Content-Type: application/json

{
  "maxActiveUsers": 10
}
```

O backend valida papel, origem, clínica, valor positivo e lock transacional antes de persistir.

## 19. Estado final e pendências de verificação

A implementação funcional está concluída e validada em frontend e backend. A checklist OpenSpec permanece com duas verificações não marcadas como concluídas por honestidade de evidência:

1. teste concorrente dedicado que altere a cota ao mesmo tempo em que cria ou reativa uma conta;
2. execução real do frontend e da API como dois processos locais, percorrendo o fluxo no navegador.

Essas pendências não invalidam a implementação já coberta por locks, testes de capacidade existentes e teste de integração da API, mas devem ser executadas antes do arquivamento definitivo da change.

## 20. Arquivos principais por responsabilidade

### Frontend

- `src/Router.tsx` — rotas de login;
- `src/page/auth/platform-sign-in.tsx` — tela de login global;
- `src/api/platform-sign-in.ts` — mutation de login;
- `src/api/platform-clinics.ts` — consulta e alteração de clínicas;
- `src/features/platform/pages/global-clinic-settings-preview-page.tsx` — tela funcional de configuração;
- `src/@types/profile.ts` — contrato do perfil;
- `src/api/firstScreen/first-screen.tsx` — redirecionamento inicial;
- `src/components/AppSidebar/index.tsx` — filtragem de navegação;
- `src/components/session-expired-redirect.tsx` — destino após expiração;
- `src/lib/base-api.ts` — tags RTK Query.

### Backend

- `src/main/resources/db/migration/V020__add_global_admin_role.sql` — estrutura e constraints;
- `src/main/java/com/agendamento/smart/model/user/UserRole.java` — enum;
- `src/main/java/com/agendamento/smart/model/user/User.java` — integridade e authorities;
- `src/main/java/com/agendamento/smart/service/PlatformAdminBootstrap.java` — provisionamento;
- `src/main/java/com/agendamento/smart/controller/auth/AuthenticationController.java` — login e perfil;
- `src/main/java/com/agendamento/smart/infra/security/SecurityConfiguration.java` — matriz de autorização;
- `src/main/java/com/agendamento/smart/infra/security/SecurityFilter.java` — leitura de tokens;
- `src/main/java/com/agendamento/smart/controller/platform/PlatformClinicSettingsController.java` — endpoints globais;
- `src/main/java/com/agendamento/smart/service/PlatformClinicSettingsService.java` — regra de cota;
- `src/main/java/com/agendamento/smart/repository/ClinicRepository.java` — busca e lock;
- `src/main/java/com/agendamento/smart/dtos/platform/` — contratos HTTP;
- `src/test/java/com/agendamento/smart/controller/platform/PlatformClinicSettingsControllerIntegrationTest.java` — teste de integração.
