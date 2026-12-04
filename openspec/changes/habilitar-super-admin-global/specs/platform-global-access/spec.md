# Spec Delta

## Purpose

Define a entrada e a sessão do administrador global e a fronteira de permissões entre a plataforma e as clínicas atendidas.

## ADDED Requirements

### Requirement: Conta global possui papel próprio e provisionamento restrito
A API MUST reconhecer `SUPER_ADMIN_GLOBAL` como papel sem vínculo com clínica ou unidade. A criação dessa conta MUST ocorrer somente por procedimento administrativo autorizado, sem cadastro público nem credenciais fixas distribuídas em migration.

#### Scenario: Provisionamento autorizado
- **WHEN** um operador autorizado provisiona uma conta global com credencial definida por canal seguro
- **THEN** a API MUST criar uma conta `SUPER_ADMIN_GLOBAL` ativa sem clínica ou unidade e MUST permitir sua autenticação

#### Scenario: Cadastro público tenta criar papel global
- **WHEN** uma requisição pública ou um administrador de clínica tenta atribuir `SUPER_ADMIN_GLOBAL` a uma conta
- **THEN** a API MUST negar a atribuição e MUST não criar uma conta global

#### Scenario: Migration em contas existentes
- **WHEN** a atualização de esquema que introduz a role global é aplicada sobre contas existentes
- **THEN** os papéis e vínculos das contas de clínica MUST permanecer válidos e nenhuma senha global fixa MUST ser inserida

### Requirement: Login da plataforma aceita apenas a identidade global
A aplicação MUST oferecer `/platform/sign-in` com login e senha. `POST /auth/platform/login` MUST emitir sessão apenas para uma conta ativa `SUPER_ADMIN_GLOBAL` com credenciais válidas; a tela MUST comunicar falhas sem conceder acesso à área interna.

#### Scenario: Credenciais globais válidas
- **WHEN** uma conta `SUPER_ADMIN_GLOBAL` ativa envia credenciais válidas no login da plataforma
- **THEN** a API MUST autenticar a conta e a aplicação MUST encaminhá-la para `/platform/clinic-settings`

#### Scenario: Conta de clínica usa o login da plataforma
- **WHEN** uma conta `ADMIN` ou `USER` envia credenciais válidas para `POST /auth/platform/login`
- **THEN** a API MUST negar a entrada na plataforma sem emitir uma nova sessão global

#### Scenario: Conta global usa o login da clínica
- **WHEN** uma conta `SUPER_ADMIN_GLOBAL` envia credenciais válidas para `POST /auth/login`
- **THEN** a API MUST negar a entrada de clínica sem emitir uma nova sessão

#### Scenario: Credenciais inválidas ou conta inativa
- **WHEN** o login da plataforma recebe credenciais inválidas ou de conta inativa
- **THEN** a API MUST negar a autenticação e a tela MUST permanecer no formulário com mensagem de falha

### Requirement: Perfil global é distinguível de um perfil de clínica
`GET /auth/me` MUST informar `role: SUPER_ADMIN_GLOBAL` para a sessão global e MUST não exigir `tenantId` ou unidade ativa desse perfil. Sessões de clínica MUST conservar seu contrato de perfil necessário às operações da clínica.

#### Scenario: Consultar perfil global
- **WHEN** uma sessão global válida consulta `/auth/me`
- **THEN** a resposta MUST identificar `SUPER_ADMIN_GLOBAL` e MUST não atribuir clínica ou unidade à conta

#### Scenario: Sessão global expira ou é encerrada
- **WHEN** a sessão global expira ou a pessoa efetua logout
- **THEN** as rotas e APIs restritas da plataforma MUST deixar de autorizar a conta até uma nova autenticação, e a aplicação MUST encaminhar a pessoa em uma rota de plataforma para `/platform/sign-in`

### Requirement: Fronteiras de plataforma e clínica são aplicadas pela API
A API MUST autorizar endpoints `/api/platform/**` somente a `SUPER_ADMIN_GLOBAL` e MUST negar a esse papel os endpoints de dados e operações de clínica. O frontend MUST ocultar navegação incompatível e negar rotas por URL direta sem consultar dados protegidos antes de confirmar o perfil.

#### Scenario: Administrador global tenta endpoint de clínica
- **WHEN** uma sessão `SUPER_ADMIN_GLOBAL` solicita uma operação de agenda, pacientes, usuários ou outra rota de clínica
- **THEN** a API MUST negar a operação sem assumir uma clínica ou unidade para essa sessão

#### Scenario: Administrador global abre rota de clínica
- **WHEN** uma sessão `SUPER_ADMIN_GLOBAL` abre uma rota interna de clínica por URL direta
- **THEN** a aplicação MUST negar a página sem iniciar consultas de dados de clínica

#### Scenario: Administrador de clínica tenta endpoint global
- **WHEN** uma sessão `ADMIN` ou `USER` solicita `/api/platform/**` ou abre `/platform/clinic-settings` por URL direta
- **THEN** a API ou a aplicação MUST negar o acesso sem expor dados de outra clínica

#### Scenario: Sessão ausente ou perfil não confirmado
- **WHEN** uma rota ou endpoint global é solicitado sem sessão válida ou sem perfil confirmado
- **THEN** a aplicação MUST não exibir dados de plataforma e a API MUST não autorizar a operação
