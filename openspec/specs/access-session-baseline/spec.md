# access-session-baseline Specification

## Purpose
Registra o comportamento atual de entrada, redirecionamento inicial e sessão que sustenta a agenda integrada à API externa.

## Requirements

### Requirement: Login envia as credenciais à API

A tela de login MUST enviar `login` e `password` para `POST /auth/login`, apresentar confirmação e navegar para a agenda quando a chamada for bem-sucedida.

#### Scenario: Credenciais aceitas pela API

- **WHEN** o formulário de login for enviado e a API responder com sucesso
- **THEN** a interface MUST navegar para `/appointments` e exibir confirmação de conexão

#### Scenario: Credenciais recusadas pela API

- **WHEN** o formulário de login receber erro da API
- **THEN** a interface MUST permanecer no fluxo de login e exibir mensagem de credenciais inválidas

### Requirement: A agenda interpreta a sessão tipada

Para carregar a agenda e seus formulários, a aplicação MUST obter `/auth/me` e exigir identificador, login, papel `ADMIN` ou `BASIC`, `tenantId` e `activeUnitId` na resposta usada pela feature. O `activeUnitId` MUST ser o contexto inicial dos controles de unidade para sessões `BASIC`.

#### Scenario: Perfil de sessão utilizado pela agenda

- **WHEN** a página de agenda iniciar a consulta de dados
- **THEN** ela MUST usar a unidade ativa e o papel retornados pelo perfil de sessão

#### Scenario: Sessão BASIC inicializa o formulário

- **WHEN** o diálogo de agendamento abrir com uma sessão `BASIC` válida
- **THEN** o controle de unidade MUST ser inicializado com `activeUnitId` e MUST permanecer sem edição pelo usuário

#### Scenario: Perfil incompleto

- **WHEN** a resposta de `/auth/me` não contiver um `activeUnitId` válido
- **THEN** a aplicação MUST tratar a sessão como inválida para a agenda e MUST impedir uma criação baseada em unidade escolhida pelo cliente

### Requirement: A entrada inicial valida a sessão ativa

Na rota raiz, a aplicação MUST validar a sessão com a API antes de encaminhar a pessoa para a área interna ou pública.

#### Scenario: Sessão válida na entrada

- **WHEN** a pessoa acessar `/` e a API confirmar sua sessão, diretamente ou após refresh
- **THEN** a aplicação MUST encaminhá-la para `/appointments`

#### Scenario: Sessão ausente ou inválida na entrada

- **WHEN** a pessoa acessar `/` e a API rejeitar a sessão, inclusive após uma tentativa de refresh
- **THEN** a aplicação MUST encaminhá-la para `/sign-in` sem exibir a agenda autenticada

### Requirement: O frontend renova uma sessão expirada uma única vez

Ao receber `401` em uma requisição autenticada, a aplicação MUST tentar `POST /auth/refresh` uma vez e repetir a requisição original somente após refresh bem-sucedido.

#### Scenario: Refresh bem-sucedido

- **WHEN** uma requisição autenticada receber `401` e o refresh token da sessão for válido
- **THEN** a aplicação MUST repetir a requisição original uma vez e entregar seu resultado ao fluxo que a iniciou

#### Scenario: Refresh rejeitado

- **WHEN** uma requisição autenticada receber `401` e `POST /auth/refresh` também for rejeitado
- **THEN** a aplicação MUST invalidar o estado local da API, encaminhar a pessoa para `/sign-in` e não repetir indefinidamente a requisição original

#### Scenario: Várias requisições expiram juntas

- **WHEN** duas ou mais requisições autenticadas receberem `401` durante a mesma expiração
- **THEN** a aplicação MUST compartilhar uma única tentativa de refresh e aguardar seu resultado antes de repetir as requisições elegíveis

### Requirement: O frontend não persiste segredos de sessão

O frontend MUST depender de cookies de sessão enviados com credenciais e MUST NOT persistir access token ou refresh token em `localStorage`, `sessionStorage`, URL ou logs.

#### Scenario: Login ou refresh concluído

- **WHEN** a API concluir login ou refresh
- **THEN** a aplicação MUST continuar operando sem gravar qualquer token de sessão em armazenamento acessível ao JavaScript
