# Spec Delta

## MODIFIED Requirements

### Requirement: Menu lateral comunica as áreas disponíveis

O menu lateral MUST apresentar Início, Agenda e Pacientes para a área
autenticada. Profissionais e Configurações MUST permanecer disponíveis para
sessões que não sejam `BASIC`, e cada entrada exibida MUST levar à rota
correspondente. A entrada da rota atual MUST ter estado ativo distinguível
visualmente e por tecnologia assistiva.

#### Scenario: Menu de sessão BASIC

- **WHEN** uma pessoa com papel `BASIC` visualizar o menu lateral em tela ampla
  ou compacta
- **THEN** o menu MUST exibir Início, Agenda e Pacientes e MUST ocultar
  Profissionais e Configurações

#### Scenario: Menu de sessão não BASIC

- **WHEN** uma pessoa com papel diferente de `BASIC` visualizar o menu lateral
- **THEN** a interface MUST preservar as entradas disponíveis para esse papel,
  incluindo Profissionais e Configurações conforme a regra vigente

#### Scenario: Navegação por uma entrada disponível

- **WHEN** uma pessoa ativar Agenda ou Pacientes no menu lateral
- **THEN** a aplicação MUST navegar para a rota interna correspondente e
  indicar a entrada selecionada como ativa

#### Scenario: Navegação para Início

- **WHEN** uma pessoa ativar Início no menu lateral
- **THEN** a aplicação MUST usar a rota inicial existente, sem declarar uma
  nova rota interna

### Requirement: Destinos não implementados são apresentados sem navegação

O menu lateral MUST apresentar Relatórios com a indicação textual `Em breve`
e, para sessões que visualizam Financeiro, MUST manter Financeiro como destino
indisponível com a mesma indicação. Para sessões `BASIC`, Financeiro MUST ser
omitido. Serviços MUST aparecer como agrupador somente para sessões autorizadas
pela apresentação vigente.

#### Scenario: Tentativa de ativar um destino em breve

- **WHEN** uma pessoa selecionar Relatórios ou Financeiro que esteja visível
- **THEN** a aplicação MUST manter a rota atual e comunicar que o destino ainda
  não está disponível

#### Scenario: Financeiro oculto para BASIC

- **WHEN** uma pessoa com papel `BASIC` visualizar o menu lateral
- **THEN** a interface MUST não renderizar Financeiro como botão, link,
  agrupador ou item indisponível

#### Scenario: Acesso ao agrupador de Serviços

- **WHEN** uma pessoa `ADMIN` visualizar o menu lateral
- **THEN** a aplicação MUST apresentar Serviços como agrupador navegável sem o
  rótulo `Em breve` e MUST exibir seus destinos disponíveis

#### Scenario: Serviços ocultos para BASIC

- **WHEN** uma pessoa com papel `BASIC` visualizar o menu lateral
- **THEN** a interface MUST não renderizar Serviços nem seus itens filhos

### Requirement: O submenu Serviços oferece Serviços oferecidos

Para sessões `ADMIN`, o menu lateral MUST apresentar o item “Serviços
oferecidos” no submenu “Serviços”, e esse item MUST navegar para
`/services/offerings` dentro da casca autenticada. O submenu não deve ser
exibido para sessões `BASIC`.

#### Scenario: ADMIN abre Serviços oferecidos

- **WHEN** uma pessoa `ADMIN` ativar “Serviços oferecidos”
- **THEN** a aplicação MUST navegar para `/services/offerings`, marcar o item
  como ativo e renderizar a tela administrativa

#### Scenario: BASIC acessa a rota administrativa

- **WHEN** uma pessoa `BASIC` ativar “Serviços oferecidos” ou acessar
  `/services/offerings` diretamente
- **THEN** a aplicação MUST manter a casca autenticada, informar que a gestão é
  exclusiva de administradores e não permitir mutations

#### Scenario: BASIC não recebe o submenu

- **WHEN** uma pessoa `BASIC` visualizar o menu lateral
- **THEN** a interface MUST ocultar o agrupador “Serviços” e o item “Serviços
  oferecidos”, sem criar um substituto visual para a mesma entrada

#### Scenario: Submenu preserva o destino de pacotes

- **WHEN** uma pessoa autorizada ativar “Pacotes” dentro de Serviços
- **THEN** a aplicação MUST continuar navegando para `/services/packages` sem
  alterar seu contrato existente

### Requirement: O menu lateral identifica a importação

O menu lateral MUST apresentar a entrada de importação de pacientes e
agendamentos somente para sessões que não sejam `BASIC`, com estado ativo
distinguível visualmente e por tecnologia assistiva quando a rota correspondente
estiver aberta.

#### Scenario: Entrada administrativa visível

- **WHEN** uma pessoa que não seja `BASIC` visualizar o menu lateral
- **THEN** a interface MUST apresentar a entrada textual de importação de
  pacientes e agendamentos e permitir sua navegação conforme a regra vigente

#### Scenario: Entrada de importação oculta para BASIC

- **WHEN** uma pessoa com papel `BASIC` visualizar o menu lateral
- **THEN** a interface MUST não renderizar a entrada de importação como link,
  botão ou item indisponível

#### Scenario: Entrada ativa

- **WHEN** a rota `/imports/patients-appointments` estiver ativa para uma
  sessão autorizada a visualizar o item
- **THEN** o item de importação MUST indicar o destino atual sem duplicar a ação
  em outro item do menu

## ADDED Requirements

### Requirement: A ocultação de menus BASIC é somente de apresentação

A ausência de uma entrada no menu para `BASIC` MUST não alterar as rotas
declaradas, a sessão, os contratos HTTP ou a autoridade de autorização da API.

#### Scenario: Rota administrativa acessada diretamente

- **WHEN** uma pessoa `BASIC` acessar diretamente uma rota cuja entrada foi
  ocultada
- **THEN** a aplicação MUST manter o comportamento de acesso administrativo já
  definido para essa rota e não oferecer mutations adicionais por causa desta
  mudança de menu

#### Scenario: Falha ou carregamento do perfil

- **WHEN** o papel da sessão ainda não estiver confirmado ou a consulta de
  perfil falhar
- **THEN** a interface MUST não exibir prematuramente menus administrativos
  destinados a perfis confirmados
