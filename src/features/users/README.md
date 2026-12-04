# Feature `users`

## Objetivo

Administrar as contas básicas `USER` da clínica da sessão, com uma unidade por
conta e cota de contas ativas informada pelo servidor.

## Contrato HTTP

| Operação | Contrato |
| --- | --- |
| Listar e obter cota | `GET /api/users` → `{ users, activeCount, maxActiveUsers }` |
| Cadastrar | `POST /api/users` com `{ login, password, unitId }` |
| Editar | `PATCH /api/users/{id}` com `{ login, unitId, password? }` |
| Ativar/desativar | `PATCH /api/users/{id}/status` com `{ active }` |

Cada item de `users` possui `id`, `login`, `role: "USER"`, `unitId`,
`unitName` e `active`. O cliente não envia clínica nem papel: a API deriva a
clínica da sessão, fixa `USER`, valida a unidade, autoriza o papel `ADMIN` e
isola os dados da clínica. A lista de unidades vem de `GET /api/units`.

O formulário solicita login com até 255 caracteres, senha inicial de 8 a 72
caracteres e uma unidade. Na edição, a senha é opcional; se o campo ficar vazio,
ele é omitido da requisição e a senha existente não é exibida.

## Cota e estado

A tela mostra `activeCount/maxActiveUsers` devolvidos pela API. O limite padrão
do backend é dois `USER` ativos por clínica, incluindo o atendente criado no
cadastro inicial e sem contar `ADMIN`. A interface desabilita cadastro ou
reativação quando a cota conhecida está cheia e também trata o conflito `409
USER_LIMIT_REACHED` retornado pela API. O servidor é a autoridade para a cota,
inclusive em requisições simultâneas e no endpoint legado de cadastro.

Uma confirmação precede ativação e desativação. Usuários desativados continuam
na lista, mas a API deve impedir autenticação e uso de sessões anteriores. A
API também rejeita alteração de unidade incompatível com um profissional
vinculado (`USER_UNIT_CHANGE_CONFLICT`).

## Limites

Somente uma sessão `ADMIN` confirmada consulta esta feature. A guarda da rota,
o menu e a página evitam apresentar controles a `BASIC`, mas não substituem a
autorização da API. O perfil global `SUPER_ADMIN_GLOBAL` não usa esta tela; sua
prévia de configuração é uma rota separada e ainda não persiste limites.
