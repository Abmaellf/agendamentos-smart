# Spec Delta

## Purpose

Permite que a administração global consulte clínicas e defina, de forma persistida, a quantidade máxima de contas `USER` ativas em cada uma.

## ADDED Requirements

### Requirement: Administrador global localiza uma clínica e consulta sua cota
`/platform/clinic-settings` MUST permitir a uma sessão `SUPER_ADMIN_GLOBAL` localizar e selecionar uma clínica. `GET /api/platform/clinics` MUST fornecer identificação da clínica, número de `USER` ativos e `maxActiveUsers` efetivo, sem dados de pacientes ou agenda.

#### Scenario: Consultar clínicas autorizadas
- **WHEN** uma sessão global abre a página e a consulta de clínicas é concluída
- **THEN** a aplicação MUST mostrar clínicas identificáveis, ocupação e limite efetivo recebidos da API

#### Scenario: Nenhuma clínica corresponde à busca
- **WHEN** a busca não retorna clínicas
- **THEN** a aplicação MUST mostrar um estado vazio sem criar uma clínica fictícia

#### Scenario: Falha na consulta
- **WHEN** a consulta de clínicas falha
- **THEN** a aplicação MUST informar a falha e oferecer nova tentativa sem apresentar um limite inventado

### Requirement: Apenas a identidade global altera o limite de USER ativos
`PATCH /api/platform/clinics/{clinicId}/settings` MUST aceitar `maxActiveUsers` inteiro e positivo para uma clínica existente, persistir o valor e devolver o estado efetivo. A aplicação MUST confirmar a alteração somente após resposta bem-sucedida da API.

#### Scenario: Atualização válida
- **WHEN** uma sessão global salva um limite positivo para uma clínica existente
- **THEN** a API MUST persistir o novo limite e a página MUST mostrar o valor confirmado pela resposta

#### Scenario: Valor inválido
- **WHEN** o limite enviado é zero, negativo, fracionário, ausente ou excede o intervalo aceito pela API
- **THEN** a API MUST rejeitar a alteração sem modificar o limite anterior e a página MUST explicar a validação

#### Scenario: Clínica inexistente
- **WHEN** a atualização aponta para uma clínica inexistente
- **THEN** a API MUST retornar ausência da clínica sem criar configuração ou alterar outra clínica

#### Scenario: Sessão sem papel global
- **WHEN** uma sessão `ADMIN` ou `USER` tenta consultar ou alterar configurações globais por HTTP
- **THEN** a API MUST negar a operação sem revelar ou alterar limites de outras clínicas

#### Scenario: Origem não confiável tenta alterar a cota
- **WHEN** uma requisição de alteração autenticada por cookie chega de uma origem não autorizada ou sem origem verificável
- **THEN** a API MUST negar a alteração sem modificar o limite da clínica

### Requirement: Alteração da cota preserva contas e controla novas vagas
A cota MUST contar somente `USER` ativos, inclusive o atendente inicial, sem contar `ADMIN`. A atualização do limite MUST ser coordenada com criações e reativações concorrentes da mesma clínica; reduzir a cota MUST não desativar contas existentes.

#### Scenario: Redução abaixo da ocupação atual
- **WHEN** o limite é reduzido abaixo do número atual de `USER` ativos
- **THEN** o novo limite MUST ser salvo, as contas MUST permanecer ativas e novas criações ou reativações MUST ser negadas até haver vaga

#### Scenario: Aumento do limite libera vagas
- **WHEN** o limite de uma clínica é aumentado acima da ocupação atual
- **THEN** a API MUST considerar o novo limite nas próximas criações e reativações dessa clínica

#### Scenario: Atualização e criação simultâneas
- **WHEN** uma alteração de limite concorre com a criação ou reativação de um `USER` da mesma clínica
- **THEN** a API MUST aplicar uma ordem consistente e MUST não admitir uma conta acima do limite efetivo no instante da operação de criação ou reativação
