# Spec Delta

## MODIFIED Requirements

### Requirement: Destinos não implementados são apresentados sem navegação

O menu lateral MUST apresentar Relatórios e Financeiro com a indicação textual
“Em breve”. Essas entradas MUST ser indisponíveis, não receber destino
navegável e não alterar a rota nem iniciar operação de domínio quando ativadas.
Serviços deixa de ser um destino indisponível e passa a ser um agrupador com
submenu navegável.

#### Scenario: Tentativa de ativar um destino em breve

- **WHEN** uma pessoa selecionar Relatórios ou Financeiro
- **THEN** a aplicação MUST manter a rota atual e comunicar que o destino ainda não está disponível

#### Scenario: Acesso ao agrupador de Serviços

- **WHEN** uma pessoa autenticada visualizar o menu lateral
- **THEN** a aplicação MUST apresentar Serviços como agrupador navegável sem o rótulo “Em breve” e MUST exibir seus destinos disponíveis

## ADDED Requirements

### Requirement: O submenu Serviços oferece Serviços oferecidos

O menu lateral MUST apresentar o item “Serviços oferecidos” no submenu
“Serviços” e esse item MUST navegar para `/services/offerings` dentro da casca
autenticada.

#### Scenario: ADMIN abre Serviços oferecidos

- **WHEN** uma pessoa `ADMIN` ativar “Serviços oferecidos”
- **THEN** a aplicação MUST navegar para `/services/offerings`, marcar o item como ativo e renderizar a tela administrativa

#### Scenario: BASIC acessa a rota administrativa

- **WHEN** uma pessoa `BASIC` ativar “Serviços oferecidos” ou acessar `/services/offerings` diretamente
- **THEN** a aplicação MUST manter a casca autenticada, informar que a gestão é exclusiva de administradores e não permitir mutations

#### Scenario: Submenu preserva o destino de pacotes

- **WHEN** uma pessoa ativar “Pacotes” dentro de Serviços
- **THEN** a aplicação MUST continuar navegando para `/services/packages` sem alterar seu contrato existente

### Requirement: A rota de Serviços oferecidos usa a casca interna responsiva

A rota `/services/offerings` MUST usar o layout autenticado comum, com topbar e
menu lateral responsivo, sem criar uma navegação paralela nem ocultar o
conteúdo principal em telas amplas ou compactas.

#### Scenario: Rota em viewport ampla

- **WHEN** uma pessoa acessar `/services/offerings` em uma viewport ampla
- **THEN** o conteúdo da gestão MUST permanecer visível ao lado do menu lateral e abaixo do topbar compartilhado

#### Scenario: Rota em viewport compacta

- **WHEN** uma pessoa acessar `/services/offerings` em uma viewport compacta
- **THEN** o conteúdo MUST permanecer interativo e o submenu MUST continuar acessível pelo painel lateral acionável
