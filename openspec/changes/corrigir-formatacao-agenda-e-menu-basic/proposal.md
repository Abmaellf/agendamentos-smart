# Proposal

## Why

A agenda, a prévia e o campo de data da contratação por pacote ainda expõem
datas em formato ISO ou na ordem mês/dia conforme a localidade nativa do
navegador, o que destoa do padrão pt-BR da interface. A agenda também confunde
o destaque da data selecionada com o dia atual e deixa a linha de grade ausente
na coluna correspondente ao dia atual. Além disso, o menu lateral apresenta
áreas administrativas para sessões `BASIC`, embora essas áreas não façam parte
do escopo de uso desse perfil.

## What Changes

- Exibir datas da prévia de contratação por pacote no padrão pt-BR, com dia,
  mês e ano em formato local, mantendo datas ISO apenas nos contratos e no
  estado técnico interno.
- Exibir o campo editável `Data inicial` da contratação por pacote como um
  controle `dd/MM/yyyy`, com máscara e validação de data civil, mantendo o
  valor ISO separado para estado técnico, prévia e payloads.
- Corrigir o destaque da tarja verde para que `Hoje` seja aplicado somente à
  coluna cuja data coincide com a data corrente; navegar para outra semana não
  deve levar o destaque de hoje para uma coluna da semana exibida.
- Restaurar a linha de grade horizontal também na coluna do dia atual, sem
  remover as linhas dos demais dias nem alterar a matriz, os horários ou os
  cartões existentes.
- Exibir uma affordance visual de ação nas células livres e futuras ao passar o
  mouse ou focar pelo teclado, sem alterar o botão acessível nem o fluxo de
  agendamento por pacote existente.
- Ocultar do menu lateral para sessões `BASIC` as entradas de importação de
  pacientes e agendamentos, Serviços, Configurações, Profissionais e
  Financeiro.
- Preservar rotas, endpoints, payloads, dados persistidos, regras de negócio e
  autorização da API; a ocultação no frontend é somente uma regra de
  apresentação e não substitui a autorização server-side.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `weekly-appointments`: padronizar datas da prévia de pacote, separar o
  destaque de hoje da data selecionada e garantir a grade horizontal sob a
  coluna atual.
- `application-shell-baseline`: restringir a apresentação das entradas
  administrativas indicadas para sessões `BASIC`.

## Impact

- Frontend: composição de `AppointmentsPage`, células da matriz semanal,
  apresentação e entrada de data de `PackageAppointmentDialog` e filtragem de
  `AppSidebar`/testes relacionados.
- Contratos HTTP, rotas, dependências, persistência e permissões de backend:
  sem alteração prevista.
- Documentação: atualizar os READMEs dos módulos de agenda, pacotes e menu
  lateral para registrar a apresentação pt-BR, a distinção entre `Hoje` e
  seleção da semana e a visibilidade do menu por papel.
- Verificação: testes de integração da agenda e da prévia, testes do menu para
  `BASIC` e `ADMIN`, lint, build e validação estrita da change.

### Fora de escopo

- Implementar bloqueios de rota ou autorização no frontend para substituir a
  API.
- Alterar a disponibilidade dos menus para `ADMIN` ou
  `SUPER_ADMIN_GLOBAL`, salvo o comportamento já exigido pelas regras atuais.
- Alterar regras de cálculo de recorrência, fuso, moeda, preço ou geração da
  prévia; somente a apresentação de datas está incluída.
