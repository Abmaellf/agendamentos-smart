# Implementação da change `gerenciar-usuarios-basicos-por-clinica`

## 1. Objetivo

Esta change implementa, em conjunto no frontend e no backend:

- CRUD de contas com perfil `USER` na rota `/users`;
- listagem, cadastro, edição, redefinição opcional de senha e ativação/desativação;
- vínculo obrigatório a uma clínica e a uma unidade da própria clínica;
- limite padrão de dois `USER` ativos por clínica;
- contagem que não inclui o `ADMIN`;
- aplicação do limite no endpoint novo e no endpoint legado;
- bloqueio de criação e reativação concorrente acima da cota;
- bloqueio de login, refresh e tokens de contas desativadas;
- página `/platform/clinic-settings` para o futuro `SUPER_ADMIN_GLOBAL`;
- campos mockados sem persistência para a configuração global;
- preservação da rota `/configuration`.

O papel `SUPER_ADMIN_GLOBAL` ainda não existe no backend. Portanto, a página
global está preparada para a futura role, mas não cria identidade, não salva o
limite e não altera a cota real.

## 2. Regras funcionais

O limite considera somente registros que atendam:

```text
role = USER
active = true
clinic_id = clínica da sessão autenticada
```

O `ADMIN` não consome vaga. O onboarding já cria um `USER` atendente, então
uma clínica nova normalmente começa em `1 de 2`.

Somente o `ADMIN` pode consultar, criar, editar, ativar e desativar `USER`.
O `BASIC` não consulta a lista administrativa. A API repete essa proteção.

O request administrativo não recebe `clinicId` nem `role`. A clínica vem do
principal autenticado e o papel criado é sempre `USER`.

Uma troca de unidade de usuário vinculado a profissional retorna
`USER_UNIT_CHANGE_CONFLICT`, porque alterar apenas o usuário poderia deixar o
profissional e seus agendamentos em unidades diferentes.

Quando não há vaga, a API retorna HTTP 409 com código
`USER_LIMIT_REACHED`. A interface desabilita o botão quando conhece a cota
cheia, mas isso é somente UX; a API é a autoridade final.

## 3. Artefatos OpenSpec

Frontend:

```text
/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/agendamento-smart-web/agendamentos-smart/openspec/changes/gerenciar-usuarios-basicos-por-clinica/
```

Arquivos:

- `proposal.md`;
- `specs/basic-user-management/spec.md`;
- `specs/global-clinic-settings-preview/spec.md`;
- `design.md`;
- `tasks.md`;
- `.openspec.yaml`.

Backend:

```text
/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/openspec/changes/gerenciar-usuarios-basicos-por-clinica/
```

Arquivos:

- `proposal.md`;
- `specs/authentication-and-users/spec.md`;
- `specs/clinic-user-capacity/spec.md`;
- `design.md`;
- `tasks.md`;
- `.openspec.yaml`.

Validação executada nos dois repositórios:

```bash
openspec validate gerenciar-usuarios-basicos-por-clinica --strict
```

Resultado:

```text
Change 'gerenciar-usuarios-basicos-por-clinica' is valid
```

A change reutiliza o contrato da change anterior
`relacionar-usuarios-unidades-clinicas`, que define a associação de usuário,
clínica e unidade.

## 4. Frontend

### 4.1. Contratos HTTP e modelos

Arquivo:

```text
src/features/users/api/users.ts:1-70
```

Antes, não existia a feature `users`. O cadastro legado em
`src/api/register-user.ts` não tinha uma tela associada e não cobria listagem,
edição, status ou cota.

Agora os modelos são:

```typescript
export interface UserAccount {
  id: string
  login: string
  role: 'USER'
  unitId: string
  unitName: string
  active: boolean
}

export interface UserListResponse {
  users: UserAccount[]
  activeCount: number
  maxActiveUsers: number
}

export interface CreateUserInput {
  login: string
  password: string
  unitId: string
}

export interface UpdateUserInput {
  login: string
  unitId: string
  password?: string
}
```

Os endpoints RTK Query ficaram:

```typescript
export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<UserListResponse, void>({
      query: () => ({ url: '/api/users' }),
      providesTags: [{ type: 'UserAccount', id: 'LIST' }],
    }),
    createUser: builder.mutation<UserAccount, CreateUserInput>({
      query: (data) => ({ url: '/api/users', method: 'POST', data }),
      invalidatesTags: [{ type: 'UserAccount', id: 'LIST' }],
    }),
    updateUser: builder.mutation<
      UserAccount,
      { id: string; data: UpdateUserInput }
    >({
      query: ({ id, data }) => ({
        url: `/api/users/\${id}`,
        method: 'PATCH',
        data,
      }),
      invalidatesTags: [{ type: 'UserAccount', id: 'LIST' }],
    }),
    updateUserStatus: builder.mutation<
      UserAccount,
      { id: string; active: boolean }
    >({
      query: ({ id, active }) => ({
        url: `/api/users/\${id}/status`,
        method: 'PATCH',
        data: { active },
      }),
      invalidatesTags: [{ type: 'UserAccount', id: 'LIST' }],
    }),
  }),
})
```

A tag `UserAccount` foi adicionada em:

```text
src/lib/base-api.ts:4-22
```

Antes não havia essa tag. Agora cada mutation invalida a lista para atualizar
contagem, status e unidades após a operação.

### 4.2. Validação

Arquivo:

```text
src/features/users/model/user-form.ts:1-58
```

Antes não havia schema de usuário. Agora o login e a senha respeitam o contrato
do backend:

```typescript
const loginSchema = z
  .string()
  .trim()
  .min(1, 'Informe o login.')
  .max(255, 'O login deve ter no máximo 255 caracteres.')

const passwordSchema = z
  .string()
  .min(8, 'A senha deve ter ao menos 8 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')

export const createUserFormSchema = z.object({
  login: loginSchema,
  password: passwordSchema,
  unitId: z.string().min(1, 'Selecione uma unidade.'),
})

export const editUserFormSchema = z.object({
  login: loginSchema,
  password: z.union([z.literal(''), passwordSchema]),
  unitId: z.string().min(1, 'Selecione uma unidade.'),
})
```

Na edição, senha vazia significa preservar a senha atual. A função
`parseUserForm`, nas linhas 34-58, remove a propriedade vazia:

```typescript
const parsed = editUserFormSchema.parse(value)
return {
  login: parsed.login,
  unitId: parsed.unitId,
  ...(parsed.password ? { password: parsed.password } : {}),
}
```

### 4.3. Mensagens de erro

Arquivo:

```text
src/features/users/model/user-errors.ts:1-47
```

Os códigos de domínio são convertidos para mensagens da interface:

```typescript
case 'USER_LIMIT_REACHED':
  return 'O limite de usuários ativos da clínica foi atingido.'
case 'LOGIN_ALREADY_EXISTS':
  return 'Este login já está cadastrado.'
case 'USER_UNIT_CHANGE_CONFLICT':
  return 'A unidade não pode ser alterada enquanto este usuário estiver vinculado a um profissional.'
case 'TENANT_RESOURCE_NOT_FOUND':
  return 'A unidade ou o usuário não está disponível para esta clínica.'
```

Também há mensagens para erro de conexão, `403`, falha de listagem, falha de
criação, falha de edição e falha de alteração de status.

### 4.4. Tela CRUD

Arquivo:

```text
src/features/users/pages/users-page.tsx:1-236
```

Antes a aplicação não tinha uma tela de usuários. A configuração antiga era
apenas:

```tsx
export default function Configuration() {
  return <div />
}
```

A nova página consulta o perfil antes das queries administrativas:

```tsx
const profileQuery = useGetProfileQuery()
const isAdmin = profileQuery.data?.role === 'ADMIN'
const usersQuery = useGetUsersQuery(undefined, { skip: !isAdmin })
const unitsQuery = useGetUnitsQuery(undefined, { skip: !isAdmin })
```

Assim, `BASIC` não dispara `GET /api/users` nem `GET /api/units`.

A tela mostra a cota:

```tsx
<p aria-label={`Usuários ativos: \${activeCount} de \${maxActiveUsers}`}>
  {activeCount} de {maxActiveUsers}
</p>
```

O botão `Novo usuário` é bloqueado quando a cota conhecida está cheia,
quando a lista está carregando ou quando as unidades falham. A API continua
validando a regra.

O formulário contém login, senha inicial ou nova senha opcional e unidade. Ele
não apresenta clínica ou papel editável. O papel é fixo em `USER` e a clínica
é derivada pelo backend.

O detalhe mostra:

- login;
- perfil `USER`;
- unidade;
- situação;
- botão de edição;
- botão de desativação ou reativação.

A confirmação de status só chama a API depois de confirmação explícita. O
cancelamento não envia request.

### 4.5. Página global mockada

Arquivo:

```text
src/features/platform/pages/global-clinic-settings-preview-page.tsx:1-31
```

A página usa somente estado local:

```tsx
const [clinic, setClinic] = useState('')
const [limit, setLimit] = useState('2')
```

Campos:

- clínica mockada;
- limite de `USER` ativos mockado;
- aviso de que a identidade global e o salvamento ainda não estão disponíveis.

Não há mutation nessa tela. Alterar os inputs não modifica a API.

### 4.6. Guard de papel

Arquivo:

```text
src/components/role-protected-route.tsx:1-47
```

Antes não havia guard reutilizável no roteador. Agora o componente:

1. consulta `/auth/me`;
2. mostra estado de carregamento;
3. mostra erro recuperável;
4. rejeita role não autorizada;
5. renderiza a página apenas após confirmação.

Trecho central:

```tsx
if (!profileQuery.isSuccess || profileQuery.data?.role !== allowedRole) {
  return (
    <section role="alert">
      <h1>Acesso não autorizado</h1>
      <p>Seu perfil não permite acessar esta página.</p>
    </section>
  )
}
```

### 4.7. Rotas

Arquivo:

```text
src/Router.tsx:4-5, 16-17, 40-57
```

Foram adicionadas:

```tsx
<Route
  path="/users"
  element={
    <RoleProtectedRoute allowedRole="ADMIN">
      <UsersPage />
    </RoleProtectedRoute>
  }
/>

<Route
  path="/platform/clinic-settings"
  element={
    <RoleProtectedRoute allowedRole="SUPER_ADMIN_GLOBAL">
      <GlobalClinicSettingsPreviewPage />
    </RoleProtectedRoute>
  }
/>
```

A rota `/configuration` permaneceu inalterada para não misturar configuração
operacional da clínica com configuração global futura.

### 4.8. Menu lateral

Arquivo:

```text
src/components/AppSidebar/index.tsx:20-25, 70-96, 171-189
```

A definição de item recebeu:

```tsx
roles?: Array<'ADMIN' | 'SUPER_ADMIN_GLOBAL'>
```

Itens novos:

```tsx
{
  label: 'Usuários',
  icon: UsersRound,
  to: '/users',
  availability: 'available',
  roles: ['ADMIN'],
},
{
  label: 'Configuração global da clínica',
  icon: Settings,
  to: '/platform/clinic-settings',
  availability: 'available',
  roles: ['SUPER_ADMIN_GLOBAL'],
},
```

Durante carregamento ou refetch, a role é considerada não confirmada. Links
privilegiados ficam ocultos até a resposta do perfil estar estável.

### 4.9. Topbar e shell

Arquivos:

```text
src/components/AppTopbar/index.tsx
src/_layout/app.tsx
```

O topbar foi ajustado para que o perfil futuro global não seja interpretado
como perfil operacional de agenda. Na rota `/platform/*`, consultas que exigem
`ADMIN`, `BASIC`, `tenantId` ou `activeUnitId` não são executadas.

Essa mudança evita erro do parser da sessão da agenda e não altera as rotas
operacionais.

### 4.10. Documentação frontend

Foram atualizados:

```text
README.md
src/README.md
src/api/README.md
src/components/README.md
src/components/AppSidebar/README.md
src/features/README.md
src/features/users/README.md
src/features/platform/README.md
src/page/Configuration/README.md
src/_layout/README.md
```

A documentação registra que a API é fonte de autorização, que a cota é
servidor-side e que a página global é mockada.

## 5. Backend

Backend base:

```text
/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/
```

### 5.1. Migration

Arquivo:

```text
src/main/resources/db/migration/V019__add_user_capacity_and_active_status.sql:1-11
```

Antes, `CLINIC` não tinha limite persistido e `USERS` não tinha estado
ativo. Agora:

```sql
ALTER TABLE CLINIC
    ADD COLUMN max_active_users INTEGER NOT NULL DEFAULT 2,
    ADD CONSTRAINT chk_clinic_max_active_users CHECK (max_active_users > 0);

ALTER TABLE USERS
    ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX idx_users_clinic_role_active ON USERS (clinic_id, role, active);
```

A migration é aditiva. Clínicas existentes recebem limite dois e usuários
existentes permanecem ativos.

### 5.2. Modelo de clínica

Arquivo:

```text
src/main/java/com/agendamento/smart/model/clinic/Clinic.java:36-43
```

Código novo:

```java
@Builder.Default
@Column(name = "max_active_users", nullable = false)
private Integer maxActiveUsers = 2;
```

O default Java acompanha o default SQL. A página mockada não possui endpoint
para editar esse campo.

### 5.3. Modelo de usuário

Arquivo:

```text
src/main/java/com/agendamento/smart/model/user/User.java:30-41, 86-89
```

Antes:

```java
@Override
public boolean isEnabled() {
    return true;
}
```

Depois:

```java
@Builder.Default
@Column(nullable = false)
private boolean active = true;

@Override
public boolean isEnabled() {
    return active;
}
```

Desativar não remove a conta nem seus vínculos. Apenas impede autenticação e
libera uma vaga.

### 5.4. Repositórios

Arquivos:

```text
src/main/java/com/agendamento/smart/repository/ClinicRepository.java:15-23
src/main/java/com/agendamento/smart/repository/UserRepository.java:17-29
```

Lock da clínica:

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select c from Clinic c where c.id = :id")
Optional<Clinic> findByIdForUpdate(@Param("id") UUID id);
```

Consultas de usuário:

```java
boolean existsByLoginIgnoreCaseAndIdNot(String login, UUID id);

long countByClinicIdAndRoleAndActiveTrue(UUID clinicId, UserRole role);

List<User> findAllByClinicIdAndRoleOrderByLoginAsc(
        UUID clinicId,
        UserRole role
);

Optional<User> findByIdAndClinicIdAndRole(
        UUID id,
        UUID clinicId,
        UserRole role
);
```

As queries impedem editar `ADMIN` e impedem atingir dados de outra clínica.

### 5.5. Serviço de cota

Arquivo:

```text
src/main/java/com/agendamento/smart/service/UserCapacityService.java:1-43
```

Código central:

```java
@Transactional(propagation = Propagation.MANDATORY)
public Clinic requireAvailableSlot(UUID clinicId) {
    Clinic clinic = lockClinic(clinicId);
    if (activeCount(clinicId) >= clinic.getMaxActiveUsers()) {
        throw new DomainException(
                "USER_LIMIT_REACHED",
                "A clínica atingiu o limite de usuários básicos ativos.",
                HttpStatus.CONFLICT);
    }
    return clinic;
}

@Transactional(readOnly = true)
public long activeCount(UUID clinicId) {
    return userRepository.countByClinicIdAndRoleAndActiveTrue(
            clinicId,
            UserRole.USER);
}
```

O bloqueio, a contagem e a inserção acontecem na mesma transação.

### 5.6. DTOs

Arquivos:

```text
src/main/java/com/agendamento/smart/dtos/user/CreateManagedUserRequest.java:1-15
src/main/java/com/agendamento/smart/dtos/user/UpdateManagedUserRequest.java:1-18
src/main/java/com/agendamento/smart/dtos/user/UpdateManagedUserStatusRequest.java:1-6
src/main/java/com/agendamento/smart/dtos/user/ManagedUserResponse.java:1-15
src/main/java/com/agendamento/smart/dtos/user/ManagedUsersResponse.java:1-10
```

Criação:

```java
public record CreateManagedUserRequest(
        @NotBlank @Size(max = 255) String login,
        @NotBlank @Size(min = 8, max = 72) String password,
        @NotNull UUID unitId
) {
}
```

Edição:

```java
public record UpdateManagedUserRequest(
        @NotBlank @Size(max = 255) String login,
        @NotNull UUID unitId,
        @Size(min = 8, max = 72) String password
) {
}
```

Status:

```java
public record UpdateManagedUserStatusRequest(
        @NotNull Boolean active
) {
}
```

Resposta individual:

```java
public record ManagedUserResponse(
        UUID id,
        String login,
        UserRole role,
        UUID unitId,
        String unitName,
        boolean active
) {
}
```

Resposta da listagem:

```java
public record ManagedUsersResponse(
        List<ManagedUserResponse> users,
        long activeCount,
        int maxActiveUsers
) {
}
```

Nenhum DTO retorna senha ou hash.

### 5.7. Serviço de gestão

Arquivo:

```text
src/main/java/com/agendamento/smart/service/UserManagementService.java:1-139
```

Listagem:

```java
@Transactional(readOnly = true)
public ManagedUsersResponse list(User principal) {
    UUID clinicId = clinicId(principal);
    Clinic clinic = clinicRepository.findById(clinicId)
            .orElseThrow(DomainException::tenantResourceNotFound);

    return new ManagedUsersResponse(
            userRepository.findAllByClinicIdAndRoleOrderByLoginAsc(
                    clinicId,
                    UserRole.USER)
                    .stream()
                    .map(this::toResponse)
                    .toList(),
            capacityService.activeCount(clinicId),
            clinic.getMaxActiveUsers());
}
```

Criação:

```java
@Transactional
public ManagedUserResponse create(
        User principal,
        CreateManagedUserRequest request
) {
    UUID clinicId = clinicId(principal);
    String login = normalizeLogin(request.login());
    assertLoginAvailable(login, null);
    ClinicUnit unit = unit(clinicId, request.unitId());
    Clinic clinic = capacityService.requireAvailableSlot(clinicId);

    User user = User.builder()
            .login(login)
            .password(passwordEncoder.encode(request.password()))
            .role(UserRole.USER)
            .clinic(clinic)
            .clinicUnit(unit)
            .active(true)
            .build();

    return toResponse(userRepository.saveAndFlush(user));
}
```

Edição:

```java
@Transactional
public ManagedUserResponse update(
        User principal,
        UUID id,
        UpdateManagedUserRequest request
) {
    UUID clinicId = clinicId(principal);
    User user = managedUser(id, clinicId);
    String login = normalizeLogin(request.login());
    assertLoginAvailable(login, id);
    ClinicUnit targetUnit = unit(clinicId, request.unitId());

    if (!user.getClinicUnit().getId().equals(targetUnit.getId())
            && professionalRepository.findByUserId(id).isPresent()) {
        throw new DomainException(
                "USER_UNIT_CHANGE_CONFLICT",
                "A unidade de um usuário vinculado a profissional não pode ser alterada.",
                HttpStatus.CONFLICT);
    }

    user.setLogin(login);
    user.setClinicUnit(targetUnit);
    if (request.password() != null) {
        user.setPassword(passwordEncoder.encode(request.password()));
    }
    return toResponse(userRepository.saveAndFlush(user));
}
```

Status:

```java
@Transactional
public ManagedUserResponse setStatus(
        User principal,
        UUID id,
        boolean active
) {
    UUID clinicId = clinicId(principal);
    capacityService.lockClinic(clinicId);
    User user = managedUser(id, clinicId);

    if (user.isActive() == active) {
        return toResponse(user);
    }
    if (active) {
        capacityService.requireAvailableSlot(clinicId);
    }

    user.setActive(active);
    return toResponse(userRepository.saveAndFlush(user));
}
```

O método `clinicId` rejeita principal nulo ou papel diferente de `ADMIN`.
O método `managedUser` exige simultaneamente ID, clínica e papel `USER`.

### 5.8. Controller

Arquivo:

```text
src/main/java/com/agendamento/smart/controller/user/UserManagementController.java:1-85
```

Contrato:

```java
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserManagementController {
    private final UserManagementService service;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ManagedUsersResponse list(
            @AuthenticationPrincipal User principal) {
        return service.list(principal);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ManagedUserResponse> create(
            @AuthenticationPrincipal User principal,
            @Valid @RequestBody CreateManagedUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(principal, request));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ManagedUserResponse update(
            @AuthenticationPrincipal User principal,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateManagedUserRequest request) {
        return service.update(principal, id, request);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ManagedUserResponse status(
            @AuthenticationPrincipal User principal,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateManagedUserStatusRequest request) {
        return service.setStatus(principal, id, request.active());
    }
}
```

### 5.9. Endpoint legado

Arquivo:

```text
src/main/java/com/agendamento/smart/service/UserRegistrationService.java:25-76
```

Antes, o endpoint legado validava administrador, clínica, login, papel e
unidade, mas não contava `USER` ativos.

Foi adicionada a dependência:

```java
private final UserCapacityService userCapacityService;
```

E a verificação:

```java
userCapacityService.requireAvailableSlot(clinicId);
```

Assim, `POST /user/register/{clinicId}` não contorna a cota criada para
`/api/users`.

### 5.10. Sessões de contas desativadas

Arquivo:

```text
src/main/java/com/agendamento/smart/infra/security/SecurityFilter.java:60-75
```

Antes:

```java
if (user != null) {
    SecurityContextHolder.getContext().setAuthentication(authentication);
}
```

Depois:

```java
if (user != null && user.isEnabled()) {
    SecurityContextHolder.getContext().setAuthentication(authentication);
}
```

Arquivo:

```text
src/main/java/com/agendamento/smart/service/AuthSessionService.java:37-105
```

Foram adicionados bloqueios em criação de sessão, refresh e
`isActive(sessionId, login)`:

```java
if (!user.isEnabled()) {
    throw new InvalidSessionException();
}
```

```java
if (!current.isUsable(now)
        || !current.getSession().getUser().isEnabled()) {
    revoke(current.getSession(), now);
    throw new InvalidSessionException();
}
```

```java
.filter(session -> session.getUser().isEnabled())
```

Com isso, a desativação impede novo login, refresh e uso de token já emitido.

## 6. Testes

### Frontend

Arquivos:

```text
src/features/users/model/user-form.test.ts
src/features/users/pages/users-page.test.tsx
src/components/__tests__/role-gated-routes.test.tsx
```

Coberturas:

- schema de login, senha e unidade;
- cadastro válido e inválido;
- ocupação `1 de 2`;
- filtro;
- detalhe;
- edição sem senha vazia;
- login duplicado;
- conflito de unidade;
- confirmação de status;
- cancelamento sem request;
- reativação acima da cota;
- `BASIC` sem consulta administrativa;
- `ADMIN` em `/users`;
- `SUPER_ADMIN_GLOBAL` na prévia;
- `ADMIN` e `BASIC` bloqueados na prévia;
- prévia sem mutation HTTP.

### Backend

Arquivo:

```text
src/test/java/com/agendamento/smart/controller/user/UserManagementControllerIntegrationTest.java:41-314
```

Cobre:

- listagem isolada por clínica;
- somente `USER` na resposta;
- ausência de senha;
- negação para `USER`;
- segunda conta criada;
- terceira conta recusada;
- endpoint legado submetido à cota;
- unidade de outra clínica recusada;
- edição e preservação de senha;
- redefinição de senha;
- conflito de profissional;
- impossibilidade de alterar `ADMIN\);
- desativação e reativação;
- login, refresh e token antigo bloqueados;
- concorrência na última vaga.

## 7. Verificações executadas

Frontend:

```bash
npm run build
npm run lint
npm run test -- src/features/users/model/user-form.test.ts --reporter=dot
```

Resultados observados:

- build TypeScript/Vite passou;
- lint passou;
- testes do schema: 3 passaram.

A suíte de página foi criada e cobre os fluxos descritos. Durante a primeira
execução foram identificados ajustes de seletor acessível relacionados ao nome
da tabela e à repetição do nome da unidade em tabela e `option`; esses testes
devem ser executados novamente antes do arquivamento.

Backend:

```bash
./mvnw verify
openspec validate gerenciar-usuarios-basicos-por-clinica --strict
```

A validação OpenSpec passou nos dois repositórios. A migration V019 deve ser
executada somente em PostgreSQL local/descartável durante a verificação; não
deve ser aplicada contra dados compartilhados como parte deste passo.

## 8. Checklist

Frontend:

- [x] Feature `src/features/users`.
- [x] Contratos RTK Query.
- [x] Validação Zod.
- [x] Listagem, filtro e detalhe.
- [x] Cadastro e edição.
- [x] Ativação/desativação.
- [x] Ocupação e limite.
- [x] Rota `/users` para `ADMIN\).
- [x] Rota global mockada.
- [x] Link de usuários filtrado por role.
- [x] Link global filtrado por `SUPER_ADMIN_GLOBAL`.
- [x] `/configuration` preservada.
- [x] Build e lint executados.

Backend:

- [x] Migration V019.
- [x] `CLINIC.max_active_users`.
- [x] `USERS.active`.
- [x] Índice da cota.
- [x] Lock pessimista de clínica.
- [x] Cota no CRUD novo.
- [x] Cota no endpoint legado.
- [x] CRUD administrativo.
- [x] Isolamento por clínica.
- [x] Proteção de unidade.
- [x] Bloqueio de contas inativas.
- [x] Testes de integração criados.
- [x] OpenSpec validado.

## 9. Limitações e próximos passos

1. Criar uma change própria para provisionar e autenticar
   `SUPER_ADMIN_GLOBAL`.
2. Criar posteriormente o endpoint real para alterar
   `max_active_users` por clínica.
3. Decidir em change própria como a cota operacional se relaciona a
   entitlements comerciais do plano `BASIC_FREE`.
4. Executar `./mvnw verify` em PostgreSQL descartável.
5. Reexecutar e ajustar a suíte completa da página de usuários.
6. Só arquivar a change depois de confirmar todos os testes, documentação e
   validação estrita.

## 10. Arquivo desta documentação

```text
docs/Implementacao-gerenciar-usuarios-basicos-por-clinica.md
```

Atualize este documento quando mudar o contrato `/api/users`, a migration V019,
o limite operacional, o papel `SUPER_ADMIN_GLOBAL` ou as rotas
`/users` e `/platform/clinic-settings`.


