# Spec Delta

## Purpose

Apresenta uma prévia restrita da futura configuração global de clínicas, sem simular persistência ou conceder privilégios a perfis já existentes.

## ADDED Requirements

### Requirement: Apenas o perfil global pode abrir a prévia de configuração
A aplicação MUST reservar `/platform/clinic-settings` e sua entrada de navegação a uma sessão autenticada cujo perfil informe `SUPER_ADMIN_GLOBAL`. Sessões `ADMIN`, `BASIC` ou sem perfil confirmado MUST não acessar a página nem receber a entrada no menu.

#### Scenario: Perfil global mockado acessa a página
- **WHEN** a resposta de perfil de uma sessão informar `SUPER_ADMIN_GLOBAL` e a pessoa abrir `/platform/clinic-settings`
- **THEN** a aplicação MUST apresentar a prévia de configuração global da clínica

#### Scenario: Administrador da clínica tenta URL direta
- **WHEN** uma sessão `ADMIN` abrir `/platform/clinic-settings` por URL direta
- **THEN** a aplicação MUST negar o acesso e MUST não revelar dados de configuração

#### Scenario: Usuário básico tenta URL direta
- **WHEN** uma sessão `BASIC` abrir `/platform/clinic-settings` por URL direta
- **THEN** a aplicação MUST negar o acesso e MUST não revelar dados de configuração

### Requirement: A prévia identifica campos sem alterar o limite real
A página MUST apresentar campos mockados identificáveis de clínica e de limite máximo de `USER` ativos, com indicação clara de que a configuração ainda não está disponível. Ela MUST não enviar mutações nem apresentar valores ilustrativos como dados persistidos.

#### Scenario: Prévia é exibida
- **WHEN** a sessão mockada `SUPER_ADMIN_GLOBAL` abre a página
- **THEN** a pessoa MUST encontrar os campos de clínica e limite e a indicação de que o salvamento ainda não está disponível

#### Scenario: Pessoa interage com campos mockados
- **WHEN** a pessoa altera os valores ilustrativos da prévia
- **THEN** a aplicação MUST não alterar o limite efetivo da API nem comunicar salvamento bem-sucedido
