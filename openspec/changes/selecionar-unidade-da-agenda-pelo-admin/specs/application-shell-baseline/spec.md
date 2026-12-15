# Spec Delta

## ADDED Requirements

### Requirement: O topbar da agenda oferece seleção de unidade ao administrador

Na rota `/appointments`, o topbar MUST apresentar a uma sessão `ADMIN` um botão nomeado para escolher a unidade da agenda e MUST identificar a unidade atualmente selecionada. Em viewport ampla, o botão MUST ficar entre a navegação de data do calendário e a primeira ação de agendamento disponível.

#### Scenario: Administrador abre a agenda em tela ampla

- **WHEN** uma pessoa `ADMIN` abrir `/appointments` em viewport ampla com uma unidade selecionada
- **THEN** o topbar MUST exibir o botão de unidade após a navegação do calendário e antes da ação de agendamento, com o nome da unidade selecionada visível ou acessível

#### Scenario: Administrador abre as opções

- **WHEN** a pessoa `ADMIN` acionar o botão de unidade por mouse ou teclado
- **THEN** a interface MUST apresentar as unidades disponíveis para a sessão com nomes distinguíveis e MUST indicar qual delas está selecionada

#### Scenario: Sessão básica ou rota fora da agenda

- **WHEN** a sessão for `BASIC` ou a rota interna atual não for `/appointments`
- **THEN** o controle de troca de unidade da agenda MUST não ser exibido nem participar da navegação por teclado

#### Scenario: Topbar compacto

- **WHEN** uma pessoa `ADMIN` abrir `/appointments` em viewport compacta
- **THEN** o controle MUST continuar identificável e acionável junto dos controles da agenda, sem sobreposição ou rolagem horizontal causada pelo topbar
