# application-shell-baseline Specification

## Purpose
Define a composição atualmente entregue da aplicação web, suas entradas de navegação e os limites explícitos das telas ainda iniciais.

## Requirements

### Requirement: A aplicação expõe as rotas entregues

A SPA MUST disponibilizar as rotas `/`, `/sign-in`, `/sign-up`, `/appointments`, `/paciente`, `/doctor` e `/configuration` na composição atual do roteador.

#### Scenario: Navegação para uma rota conhecida

- **WHEN** o navegador acessar uma rota declarada
- **THEN** a aplicação MUST renderizar o componente associado àquela rota dentro do layout aplicável

### Requirement: Áreas autenticadas usam a casca visual comum

As rotas de agenda, pacientes, profissional e configuração MUST usar o layout interno compartilhado. Esse layout MUST apresentar um topbar compartilhado acima do conteúdo e a navegação principal em um menu lateral: persistente ao lado do conteúdo em telas amplas e em painel lateral acionável em telas compactas. Login e cadastro MUST continuar usando o layout de autenticação.

#### Scenario: Entrada na agenda

- **WHEN** a rota `/appointments` for renderizada
- **THEN** a página MUST ser composta dentro do layout interno da aplicação, com o topbar compartilhado disponível

#### Scenario: Área interna em tela ampla

- **WHEN** uma pessoa acessar uma rota interna em uma tela ampla
- **THEN** o topbar MUST permanecer visível acima do conteúdo, o conteúdo MUST permanecer visível ao lado do menu lateral persistente e a navegação horizontal legada MUST não ser exibida

#### Scenario: Área interna em tela compacta

- **WHEN** uma pessoa acessar uma rota interna em uma tela compacta
- **THEN** o topbar MUST permanecer acessível com um controle hamburger nomeado para abrir o painel lateral, sem impedir a leitura ou interação com o conteúdo

#### Scenario: Fechamento do painel compacto

- **WHEN** o painel lateral compacto estiver aberto e a pessoa acionar seu controle de fechamento ou a tecla Escape
- **THEN** o painel MUST fechar e devolver o foco ao controle hamburger que o abriu

### Requirement: Telas sem fluxo completo permanecem identificáveis

As rotas de profissional e configuração MUST continuar acessíveis como telas iniciais, sem representar que seus cadastros ou configurações já estejam implementados.

#### Scenario: Acesso a profissional ou configuração

- **WHEN** uma pessoa navegar para `/doctor` ou `/configuration`
- **THEN** a interface MUST apresentar a tela disponível sem executar operação de domínio não implementada

### Requirement: Menu lateral comunica as áreas disponíveis

O menu lateral MUST apresentar a identidade visual da clínica, ícones e rótulos para Início, Agenda, Pacientes, Profissionais e Configurações. Cada entrada disponível MUST levar à rota já entregue correspondente; Início MUST usar a rota inicial existente. A entrada da rota atual MUST ter estado ativo distinguível visualmente e por tecnologia assistiva.

#### Scenario: Navegação por uma entrada disponível

- **WHEN** uma pessoa ativar Agenda, Pacientes, Profissionais ou Configurações no menu lateral
- **THEN** a aplicação MUST navegar para a rota interna correspondente e indicar a entrada selecionada como ativa

#### Scenario: Navegação para Início

- **WHEN** uma pessoa ativar Início no menu lateral
- **THEN** a aplicação MUST usar a rota inicial existente, sem declarar uma nova rota interna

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

### Requirement: Menu lateral reproduz os elementos funcionais da referência visual

O menu lateral MUST incluir cabeçalho de marca, controle de abertura ou fechamento conforme o espaço disponível, agrupamento vertical de navegação e card informativo de rodapé. O card informativo MUST ser apenas apresentacional nesta mudança e não iniciar navegação externa ou ação de domínio.

#### Scenario: Exibição do card informativo

- **WHEN** o menu lateral estiver visível
- **THEN** o card informativo MUST ser exibido como conteúdo não interativo no rodapé do menu

### Requirement: O topbar apresenta as ações globais da referência

O topbar das rotas internas MUST apresentar busca, navegação de data, ação de agendamento quando disponível, notificações e acesso ao perfil, com nomes acessíveis e sem sobrepor o conteúdo em telas amplas ou compactas.

#### Scenario: Exibição das ações do topbar

- **WHEN** uma rota interna for renderizada
- **THEN** o topbar MUST exibir um campo de busca, o controle “Hoje”, a data corrente, controles de período anterior e próximo, o controle de notificações e o controle de perfil; o botão “Agendar” MUST ser exibido quando o fluxo de agendamento estiver disponível para a sessão

#### Scenario: Ações do topbar em viewport estreita

- **WHEN** o topbar for renderizado em uma viewport estreita
- **THEN** seus controles MUST permanecer utilizáveis, com agrupamento ou ocultação responsiva que não crie rolagem horizontal nem cubra o conteúdo principal

### Requirement: O controle hamburger governa a navegação lateral

O topbar MUST oferecer um único controle hamburger nomeado para alternar a navegação lateral conforme o espaço disponível, comunicando seu estado por tecnologia assistiva.

#### Scenario: Recolher a navegação em tela ampla

- **WHEN** uma pessoa ativar o controle hamburger em uma tela ampla com a sidebar expandida
- **THEN** a sidebar MUST ser recolhida para o estado compacto de ícones, o conteúdo MUST ocupar o espaço liberado e o controle MUST informar que a navegação pode ser expandida

#### Scenario: Expandir a navegação em tela ampla

- **WHEN** uma pessoa ativar o controle hamburger em uma tela ampla com a sidebar recolhida
- **THEN** a sidebar MUST ser expandida novamente, mantendo a rota atual e os rótulos da navegação disponíveis

#### Scenario: Abrir a navegação em tela compacta

- **WHEN** uma pessoa ativar o controle hamburger em uma tela compacta
- **THEN** o painel lateral MUST abrir como diálogo nomeado, com foco e rolagem de fundo tratados conforme a casca responsiva existente

### Requirement: A navegação temporal do topbar controla a data visível

O topbar MUST exibir a data corrente em pt-BR, oferecer um controle “Hoje” e permitir avançar ou retroceder o período semanal sem alterar a URL ou criar uma rota.

#### Scenario: Voltar para hoje

- **WHEN** uma pessoa ativar o controle “Hoje”
- **THEN** a data compartilhada da casca MUST voltar para a data atual e a data apresentada MUST ser atualizada em pt-BR

#### Scenario: Navegar entre períodos

- **WHEN** uma pessoa ativar o controle de período anterior ou próximo
- **THEN** a data compartilhada MUST retroceder ou avançar sete dias, respectivamente, e a agenda MUST refletir o novo período quando a pessoa estiver na rota `/appointments`

#### Scenario: Escolher uma data pelo controle textual

- **WHEN** uma pessoa ativar a data apresentada e selecionar uma data válida
- **THEN** a data compartilhada MUST assumir o valor selecionado e a agenda MUST refletir a semana correspondente quando estiver disponível

### Requirement: A busca do topbar é identificável e não inventa um contrato de pesquisa

O topbar MUST apresentar um campo de busca com o texto “Buscar paciente, serviço ou horário...” e indicação visual do atalho `⌘ K`. Esta change MUST garantir apenas a entrada e a identificação acessível do campo, sem exigir endpoint ou resultado de busca global.

#### Scenario: Identificar o campo de busca

- **WHEN** uma pessoa navegar pelos controles do topbar
- **THEN** encontrará um campo com nome acessível de busca e o placeholder “Buscar paciente, serviço ou horário...”

#### Scenario: Informar um termo de busca

- **WHEN** uma pessoa digitar um termo no campo de busca
- **THEN** o campo MUST conservar o valor digitado sem alterar a rota ou iniciar uma requisição não definida por esta capability

### Requirement: Perfil e notificações são acessíveis no topbar

O topbar MUST apresentar um controle de notificações e um controle de perfil com avatar, identificação disponível da conta e indicador visual de expansão. O indicador de notificações não pode ser tratado como fonte de autorização ou dado remoto novo nesta change.

#### Scenario: Acessar o menu de perfil

- **WHEN** uma pessoa ativar o controle de avatar ou perfil
- **THEN** a aplicação MUST abrir o menu de conta existente com a identificação disponível do perfil e sem exigir uma nova rota de perfil

#### Scenario: Abrir os detalhes do perfil

- **WHEN** uma pessoa ativar a opção “Perfil” no menu de conta
- **THEN** a aplicação MUST abrir o modal de detalhes do perfil sobre a rota atual, mantendo o menu e o topbar fora do fluxo de navegação

#### Scenario: Identificar notificações

- **WHEN** o topbar for renderizado
- **THEN** o controle de notificações MUST ter nome acessível e, quando houver uma contagem de não lidas fornecida pela interface, MUST exibir essa contagem em um indicador visual separado

#### Scenario: Ativar notificações sem fluxo entregue

- **WHEN** uma pessoa ativar o controle de notificações enquanto não houver fluxo de notificações implementado
- **THEN** a aplicação MUST manter a rota e não iniciar chamada HTTP ou operação de domínio não especificada

### Requirement: O topbar evita duplicidade com a agenda

Quando os controles de data e agendamento forem fornecidos pela casca interna, a página de agenda MUST manter seu conteúdo de agenda sem duplicar o mesmo conjunto de controles no cabeçalho local.

#### Scenario: Agenda com topbar compartilhado

- **WHEN** a rota `/appointments` for renderizada com o topbar
- **THEN** deve existir uma única instância funcional dos controles de data e da ação “Agendar”, e o conteúdo da agenda MUST continuar visível abaixo do topbar

### Requirement: O menu de conta encerra a sessão

A opção “Sair” do menu de conta MUST solicitar o encerramento da sessão e retirar a pessoa da área autenticada.

#### Scenario: Logout concluído

- **WHEN** uma pessoa autenticada ativar “Sair” e a API concluir `POST /auth/logout`
- **THEN** a aplicação MUST fechar o menu, limpar o estado de dados autenticados, navegar para `/sign-in` e exibir confirmação de saída

#### Scenario: Logout indisponível na API

- **WHEN** uma pessoa autenticada ativar “Sair” e a chamada de logout falhar por rede ou por sessão já expirada
- **THEN** a aplicação MUST limpar o estado local, navegar para `/sign-in` e não manter a área autenticada acessível pela interface atual

#### Scenario: Ação de saída no menu aberto

- **WHEN** uma pessoa abrir o menu de conta
- **THEN** encontrará uma ação nomeada “Sair” com semântica de controle acionável e sem exigir uma rota intermediária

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
