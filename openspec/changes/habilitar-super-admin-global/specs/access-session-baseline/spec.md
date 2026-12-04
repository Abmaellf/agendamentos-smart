# Spec Delta

## MODIFIED Requirements

### Requirement: A entrada inicial valida a sessão ativa

Na rota raiz, a aplicação MUST validar a sessão com a API e encaminhar a pessoa conforme o papel confirmado, sem abrir uma área interna apenas pela presença de cookie.

#### Scenario: Sessão válida na entrada

- **WHEN** a pessoa acessar `/` e a API confirmar uma sessão `ADMIN` ou `BASIC`, diretamente ou após refresh
- **THEN** a aplicação MUST encaminhá-la para `/appointments`

#### Scenario: Sessão global válida na entrada

- **WHEN** a pessoa acessar `/` e a API confirmar uma sessão `SUPER_ADMIN_GLOBAL`, diretamente ou após refresh
- **THEN** a aplicação MUST encaminhá-la para `/platform/clinic-settings` sem carregar dados de clínica

#### Scenario: Sessão ausente ou inválida na entrada

- **WHEN** a pessoa acessar `/` e a API rejeitar a sessão, inclusive após uma tentativa de refresh
- **THEN** a aplicação MUST encaminhá-la para `/sign-in` sem exibir a agenda ou dados da plataforma

#### Scenario: Papel não reconhecido na entrada

- **WHEN** a API confirmar uma sessão cujo papel não seja suportado pela aplicação
- **THEN** a aplicação MUST negar a entrada em áreas internas sem assumir um papel de clínica
