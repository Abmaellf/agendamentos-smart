# Design

## Context

Ver `proposal.md` e os deltas para o contrato. A SPA já consulta `/auth/me`, mas não tem CRUD de usuários nem guarda central de rotas. O backend irmão já associa cada `USER` a uma clínica e unidade e cria um atendente `USER` no onboarding; não possui cota nem estado ativo. A change `relacionar-usuarios-unidades-clinicas` define o escopo que esta entrega consome.

## Goals / Non-Goals

**Goals:**

- Manter um único contrato HTTP para o CRUD administrativo e exibir a cota retornada pelo servidor.
- Impedir consultas administrativas antes de confirmar o papel da sessão.
- Distinguir uma prévia global mockada de uma configuração persistida.

**Non-Goals:**

- Criar ou provisionar `SUPER_ADMIN_GLOBAL` na API.
- Permitir ao `ADMIN` da clínica alterar o limite.
- Mudar o contrato operacional da agenda ou a associação clinic/unit existente.

## Decisions

### Criar a feature de usuários sob `src/features/users`

O módulo concentra contratos, estado da página, formulário, tabela e diálogos seguindo a organização de `services` e `packages`. A rota `/users` carrega `/auth/me` antes de consultar os usuários; `BASIC` e falha de perfil recebem estado de acesso negado. O menu usa o mesmo perfil para mostrar o destino apenas a `ADMIN`. Ocultar o link ou bloquear a página melhora a interface, mas a API continua sendo a única fonte de autorização.

### Usar contratos administrativos novos e explícitos

`GET /api/users` devolve `{ users, activeCount, maxActiveUsers }`, onde a lista contém apenas contas `USER` da clínica do principal e cada item possui `id`, `login`, `role`, `unitId`, `unitName` e `active`. `POST /api/users` recebe `{ login, password, unitId }`; `PATCH /api/users/{id}` recebe `{ login, unitId, password? }`; `PATCH /api/users/{id}/status` recebe `{ active }`. O papel e a clínica não são selecionáveis no cliente. A consulta de unidades existente fornece as opções do seletor. O endpoint legado de cadastro permanece funcional, mas aplica a mesma cota no servidor.

Usar somente o endpoint legado exigiria compor listagem, atualização e estado sem contrato correspondente. Guardar o limite ou filtrar contas de outra clínica no browser produziria uma proteção aparente e foi descartado.

### Tratar a cota como dado do servidor

A tela apresenta `activeCount/maxActiveUsers`, desabilita cadastro ou reativação quando a cota conhecida está cheia e trata `409 USER_LIMIT_REACHED` após qualquer tentativa. A API persiste o limite por clínica com padrão dois e o estado ativo, serializa alterações que consomem vagas por clínica e conta somente `USER` ativos. A desativação encerra a validade operacional da conta inclusive para tokens existentes. A edição de unidade de usuário vinculado a profissional será recusada com conflito se alterar a unidade, evitando inconsistência com agendamentos. Senha omitida na edição permanece intacta.

### Separar a prévia global da configuração operacional

`/platform/clinic-settings` usa guarda baseada em `role === 'SUPER_ADMIN_GLOBAL'` no perfil recebido e menu exclusivo. O backend ainda não emite esse papel, portanto nenhuma conta real alcança a rota nesta fase. A tela mostra campos ilustrativos de clínica e limite com salvamento indisponível e nenhum request de escrita. A rota `/configuration` atual não é reaproveitada porque a documentação a reserva para configurações operacionais da clínica.

## Risks / Trade-offs

- [Frontend e API implantados em momentos diferentes] → implantar API e migration antes da tela e mostrar erro recuperável se o novo contrato ainda não estiver disponível.
- [Duas criações ou reativações simultâneas] → serializar a verificação de cota na API por clínica; a interface sempre trata `409`.
- [Uma clínica existente já possui mais de dois `USER` ativos] → preservar as contas e bloquear novas vagas até a ocupação cair abaixo do limite, sem desativação automática.
- [A página global pode parecer funcional] → rotular campos como mock e não oferecer ação de gravação.
- [Mudança de unidade de conta profissional] → mostrar o conflito da API e preservar o vínculo anterior.

## Migration Plan

1. A API aplica a migration autorizada com limite padrão dois por clínica e contas existentes ativas, sem mutar dados compartilhados nesta sessão.
2. A API publica os endpoints administrativos, autorização, cota e bloqueio de contas inativas; testes locais verificam o contrato.
3. O frontend integra as rotas e a navegação após o contrato estar definido, com testes de acesso e fluxo CRUD.
4. Em rollback do frontend, remover as novas rotas não altera dados. Em rollback da API, manter as colunas adicionadas e os estados já gravados para evitar perda de decisões administrativas; só reverter a aplicação após verificar compatibilidade com o esquema expandido.
