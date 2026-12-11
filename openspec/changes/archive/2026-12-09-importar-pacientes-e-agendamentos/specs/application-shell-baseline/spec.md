# Spec Delta

## ADDED Requirements

### Requirement: A área interna oferece a rota de importação

A SPA MUST disponibilizar `/imports/patients-appointments` dentro do layout
interno compartilhado. A rota MUST preservar o topbar e o menu lateral das
demais áreas autenticadas e MUST delegar a autorização da operação à API.

#### Scenario: Navegação administrativa

- **WHEN** uma pessoa `ADMIN` selecionar a opção de importação no menu
- **THEN** a aplicação MUST navegar para `/imports/patients-appointments` dentro da casca interna

#### Scenario: Acesso direto sem permissão

- **WHEN** uma pessoa `BASIC` abrir a rota diretamente
- **THEN** a casca MUST permanecer disponível, mas a página MUST apresentar o estado de acesso administrativo e não oferecer envio

### Requirement: O menu lateral identifica a importação

O menu lateral MUST apresentar uma entrada textual de importação de pacientes e
agendamentos, com estado ativo distinguível visualmente e por tecnologia
assistiva quando a rota correspondente estiver aberta.

#### Scenario: Entrada ativa

- **WHEN** a rota `/imports/patients-appointments` estiver ativa
- **THEN** o item de importação MUST indicar o destino atual sem duplicar a ação em outro item do menu
