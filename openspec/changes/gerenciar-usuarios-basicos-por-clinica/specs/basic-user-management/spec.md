# Spec Delta

## Purpose

Permite que o administrador mantenha as contas básicas da própria clínica e acompanhe a cota de contas ativas determinada pela API.

## ADDED Requirements

### Requirement: Gestão de usuários básicos é exclusiva do administrador da clínica
A aplicação MUST disponibilizar a tela `/users` e sua entrada de navegação somente para sessões `ADMIN`. A tela MUST consultar e operar apenas contas `USER` da clínica autenticada; a API MUST ser a autoridade de autorização e isolamento.

#### Scenario: Administrador acessa a gestão
- **WHEN** uma sessão `ADMIN` abre `/users`
- **THEN** a aplicação MUST apresentar a gestão de usuários básicos da sua clínica

#### Scenario: Usuário básico tenta acessar diretamente
- **WHEN** uma sessão `BASIC` abre `/users` por URL direta
- **THEN** a aplicação MUST negar o acesso à tela e MUST não iniciar consultas ou alterações administrativas

#### Scenario: Perfil indisponível
- **WHEN** o perfil da sessão não pode ser confirmado
- **THEN** a aplicação MUST não mostrar dados nem controles administrativos

### Requirement: O administrador consulta contas e cota efetiva
A tela MUST listar contas `USER` com login, unidade e estado, permitindo inspecionar uma conta e filtrar a lista. A tela MUST mostrar a quantidade de `USER` ativos e o limite efetivo fornecidos pela API, incluindo estados de carregamento, vazio e falha recuperável.

#### Scenario: Lista recebida
- **WHEN** a API devolve as contas da clínica com `activeCount` e `maxActiveUsers`
- **THEN** a tela MUST mostrar as contas e a ocupação da cota com esses valores

#### Scenario: Limite padrão após cadastro inicial
- **WHEN** a clínica tem seu `USER` inicial ativo e limite efetivo dois
- **THEN** a tela MUST mostrar uma conta ativa de duas vagas, sem contar o `ADMIN`

#### Scenario: Falha de consulta
- **WHEN** a consulta de usuários falha
- **THEN** a tela MUST comunicar a falha e oferecer nova tentativa sem apresentar contagens inventadas

### Requirement: Administrador cadastra uma conta USER em uma unidade da clínica
O cadastro MUST solicitar login, senha e exatamente uma unidade disponível na clínica. O papel enviado MUST ser `USER`, e a clínica MUST ser derivada da sessão pela API. A aplicação MUST comunicar validações, login duplicado e limite atingido sem considerar o bloqueio local como autorização definitiva.

#### Scenario: Cadastro válido abaixo da cota
- **WHEN** o administrador salva login e senha válidos com uma unidade da sua clínica e há vaga
- **THEN** a API MUST criar uma conta `USER` ativa vinculada somente à clínica e à unidade selecionadas, e a tela MUST atualizar lista e ocupação

#### Scenario: Cota atingida
- **WHEN** o administrador tenta criar um `USER` ativo após atingir o limite efetivo
- **THEN** a API MUST rejeitar a criação e a tela MUST explicar que o limite da clínica foi atingido

#### Scenario: Unidade inválida
- **WHEN** o cadastro informa uma unidade que não pertence à clínica autenticada
- **THEN** a API MUST rejeitar a criação sem gravar usuário

### Requirement: Administrador edita dados permitidos da conta USER
A edição MUST permitir alterar login e unidade e, quando informada, redefinir a senha, sem permitir mudar o papel ou a clínica. A senha atual MUST nunca ser exibida. A API MUST recusar mudança de unidade que deixaria um profissional vinculado inconsistente.

#### Scenario: Edição válida
- **WHEN** o administrador altera dados permitidos de um `USER` da própria clínica
- **THEN** a API MUST persistir os novos dados e a tela MUST atualizar o detalhe e a lista

#### Scenario: Senha omitida na edição
- **WHEN** o administrador salva a edição sem informar nova senha
- **THEN** a API MUST preservar a senha existente

#### Scenario: Profissional vinculado impede mudança de unidade
- **WHEN** a conta está vinculada a um profissional e o administrador solicita outra unidade
- **THEN** a API MUST rejeitar a mudança e a tela MUST apresentar o motivo sem perder os dados anteriores

#### Scenario: Conta de outra clínica
- **WHEN** um `ADMIN` tenta editar o identificador de uma conta de outra clínica
- **THEN** a API MUST negar a operação sem expor ou alterar essa conta

### Requirement: Administrador ativa e desativa contas USER
A tela MUST pedir confirmação antes de alterar o estado da conta. A API MUST desativar ou reativar somente `USER` da clínica autenticada, impedir uso de sessão desativada e aplicar a cota ao reativar. O estado MUST permanecer visível após atualização.

#### Scenario: Desativação confirmada
- **WHEN** o administrador confirma a desativação de um `USER` ativo
- **THEN** a conta MUST ficar inativa, a ocupação MUST diminuir e credenciais ou sessão anterior dessa conta MUST deixar de autorizar operações

#### Scenario: Reativação dentro da cota
- **WHEN** o administrador reativa um `USER` inativo e existe vaga
- **THEN** a conta MUST ficar ativa e a ocupação MUST aumentar

#### Scenario: Reativação sem vaga
- **WHEN** o administrador tenta reativar um `USER` e a cota efetiva já está cheia
- **THEN** a API MUST rejeitar a operação sem alterar o estado e a tela MUST comunicar o limite

#### Scenario: Cancelamento da confirmação
- **WHEN** o administrador cancela a confirmação de ativação ou desativação
- **THEN** a aplicação MUST manter o estado anterior e MUST não enviar alteração à API
