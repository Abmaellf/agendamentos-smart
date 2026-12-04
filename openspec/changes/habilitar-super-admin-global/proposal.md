# Proposal

## Why

A rota `/platform/clinic-settings` é apenas uma prévia sem persistência, e a API ainda não reconhece `SUPER_ADMIN_GLOBAL`. A plataforma precisa de uma identidade administrativa própria para ajustar, com autorização no servidor, o limite de usuários de cada clínica.

## What Changes

- Criar entrada em `/platform/sign-in` exclusiva para `SUPER_ADMIN_GLOBAL`, sem cadastro público, com sessão e redirecionamento apropriados ao papel. O login da clínica continuará em `/sign-in`.
- Introduzir a role global na API, com perfil sem vínculo obrigatório a clínica ou unidade, provisionamento administrativo seguro e uma migration que atualize as restrições do banco sem incluir credenciais fixas.
- Impedir que contas globais operem endpoints de clínica e que `ADMIN`/`USER` operem endpoints da plataforma. O bloqueio visual no frontend não substitui a autorização da API.
- Transformar a prévia existente de `/platform/clinic-settings` em configuração real: localizar uma clínica, consultar ocupação e limite, alterar o máximo de `USER` ativos e receber confirmação ou erro verificável.
- Preservar a cota padrão de dois `USER` ativos por clínica. Ao reduzir a cota abaixo da ocupação atual, preservar as contas existentes e impedir novas criações ou reativações até haver vaga.
- Aposentar a capability `global-clinic-settings-preview` após a conclusão da change predecessora `gerenciar-usuarios-basicos-por-clinica`, substituindo-a pela configuração persistida. O redirecionamento inicial também depende da change ainda não arquivada `implementar-logout-e-refresh-token`. Esta change não considera as predecessoras concluídas nem as arquiva.

## Capabilities

### New Capabilities

- `platform-global-access`: entrada, sessão, provisionamento e fronteira de autorização do administrador global.
- `platform-clinic-settings`: consulta e alteração persistida do limite de `USER` ativos por clínica pelo administrador global.

### Modified Capabilities

- `access-session-baseline`: redirecionamento inicial de sessão validada passa a considerar o papel; o login de clínica e a agenda conservam seus contratos próprios.
- `global-clinic-settings-preview`: remove os requisitos da prévia mockada, atualmente definidos apenas na change ativa predecessora, e aposenta a capability vazia.

## Impact

- Frontend: nova rota `/platform/sign-in`, evolução de `/platform/clinic-settings`, perfil tipado, guardas, navegação e testes. A rota `/configuration` da clínica permanece separada.
- Contratos HTTP propostos: `POST /auth/platform/login`, `GET /auth/me` com papel global e sem tenant, `GET /api/platform/clinics` e `PATCH /api/platform/clinics/{clinicId}/settings`. Os endpoints administrativos da clínica conservam a cota efetiva fornecida pela API.
- API irmã `../../api-agendamento-smart-api/agendamento-smart-api`: nova role, política de acesso, operações globais e migration após a versão atual, com testes de autenticação, isolamento e concorrência. A implementação nesse repositório exige sua própria change OpenSpec antes de editar código.
- Dados e permissões: conta global sem clínica/unidade; limite por clínica já persistido e alterado apenas por `SUPER_ADMIN_GLOBAL`.
- Fora de escopo: acesso global a dados de pacientes, agendas ou operação das clínicas; gestão de contas globais pela interface; outros parâmetros globais; deploy, execução de migration em ambiente compartilhado e arquivamento de changes.
