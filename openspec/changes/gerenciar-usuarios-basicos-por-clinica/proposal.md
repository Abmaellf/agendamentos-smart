# Proposal

## Why

O administrador da clínica não dispõe de uma tela para manter contas básicas nem de uma indicação confiável de quantas vagas restam. A API também não aplica o limite de contas `USER` ativas por clínica. A administração global ainda não possui identidade implementada, mas precisa de uma representação explícita do futuro ajuste desse limite.

## What Changes

- Criar um CRUD administrativo de contas `USER` para listar, cadastrar, editar e ativar/desativar usuários da própria clínica, incluindo escolha de uma única unidade no cadastro.
- Mostrar o total de `USER` ativos e o limite efetivo informado pela API. O padrão é dois por clínica, sem contar `ADMIN`, e a API impede criação ou reativação acima desse limite, inclusive pelo endpoint legado.
- Adicionar uma página separada de configuração global da clínica com campos mockados para clínica e limite. Somente uma sessão que declare `SUPER_ADMIN_GLOBAL` poderá abrir ou ver o acesso à página; não haverá gravação nem identidade global real nesta entrega.
- Integrar o frontend aos novos contratos administrativos da API e apresentar falhas de autorização, validação e limite sem tratar o bloqueio visual como garantia de segurança.

## Capabilities

### New Capabilities

- `basic-user-management`: CRUD administrativo de contas básicas, vínculo à unidade da própria clínica e apresentação do limite efetivo retornado pela API.
- `global-clinic-settings-preview`: acesso exclusivo da futura identidade global a uma prévia de configuração do limite de usuários por clínica.

### Modified Capabilities

Nenhuma. A rota `/configuration` existente permanece como placeholder operacional; o novo destino global é distinto e os requisitos atuais da casca continuam válidos.

## Impact

- Frontend: nova feature `src/features/users`, rota administrativa `/users`, rota mock `/platform/clinic-settings`, menu lateral, modelos/consultas HTTP, testes e documentação dos módulos afetados.
- API irmã: mudança coordenada de mesmo identificador para `GET/POST /api/users`, `PATCH /api/users/{id}` e `PATCH /api/users/{id}/status`, limite persistido por clínica, estado ativo do usuário e aplicação transacional da cota. A API deriva a clínica da sessão e autoriza as operações.
- Dados: migration Flyway autorizada para limite e estado ativo, preservando os usuários atuais como ativos. A criação inicial do atendente ocupa uma das duas vagas padrão.
- Dependência: a change em andamento `relacionar-usuarios-unidades-clinicas` já define o vínculo `USER` com uma unidade da própria clínica e o escopo `ADMIN` em todas as unidades da sua clínica.
- Fora de escopo: provisionamento/autenticação de `SUPER_ADMIN_GLOBAL`, alteração real do limite pela página mock, criação de múltiplas clínicas/unidades para um `USER` e arquivamento das changes.
