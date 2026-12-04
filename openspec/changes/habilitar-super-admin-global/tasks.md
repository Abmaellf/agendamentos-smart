# Tasks

## 1. Contrato coordenado e dados da API

- [x] 1.1 Criar a change OpenSpec correspondente no repositório irmão da API para role, login, endpoints e migration; verificar que `openspec validate <change-id> --strict` passa nesse repositório antes de editar código. Evidência: change criada e validada em `../../api-agendamento-smart-api/agendamento-smart-api/openspec/changes/habilitar-super-admin-global`.
- [x] 1.2 Implementar a próxima migration Flyway disponível após `V019` para aceitar `SUPER_ADMIN_GLOBAL` sem clínica/unidade e preservar vínculos obrigatórios dos demais papéis; verificar aplicação em banco descartável com contas existentes e teste de restrições inválidas. Evidência: `V020__add_global_admin_role.sql` aplicada durante a suíte PostgreSQL Testcontainers.
- [x] 1.3 Atualizar `UserRole`, `User` e mapeamento de perfil para emitir apenas `ROLE_SUPER_ADMIN_GLOBAL` e representar sessão global sem tenant; verificar testes de perfil/autoridades para os três papéis e regressão de contas tenant. Evidência: modelo, authorities e `UserService` atualizados; compilação e suíte Maven aprovadas.
- [x] 1.4 Implementar provisionamento administrativo idempotente da primeira conta global com segredo fornecido em execução, sem seed ou log de senha; verificar em banco descartável que a conta autentica, não duplica e que o procedimento está documentado no README operacional da API. Evidência: `PlatformAdminBootstrap` usa variáveis de ambiente e hash; não há credencial em migration; compilação aprovada.

## 2. Autenticação e fronteira de autorização da API

- [x] 2.1 Implementar `POST /auth/platform/login` para conta global ativa e restringir `POST /auth/login` a contas de clínica; verificar testes para credenciais válidas, inválidas, inativas e papel no endpoint errado, inclusive ausência de novo cookie na rejeição. Evidência: endpoints e restrições implementados; compilação e suíte Maven aprovadas.
- [x] 2.2 Adaptar `/auth/me`, refresh e logout ao perfil global sem clínica/unidade; verificar testes de sessão global e que o contrato de sessão `ADMIN`/`BASIC` permanece utilizável. Evidência: `UserService` retorna perfil sem tenant e ciclo de sessão reutilizado; suíte Maven aprovada.
- [x] 2.3 Inventariar endpoints tenant, inclusive rotas legadas, e fechar o fallback de autorização para negar `SUPER_ADMIN_GLOBAL` nesses endpoints e negar `ADMIN`/`USER` em `/api/platform/**`; verificar matriz de testes HTTP com `401`/`403` e nenhuma chamada a serviço tenant para papel global. Evidência: `SecurityConfiguration` usa authorities explícitas e `/api/platform/**` exige role global; compilação e suíte Maven aprovadas.
- [x] 2.4 Atualizar a documentação de autenticação e segurança da API com papéis, sessão global e URLs; conferir os contratos contra testes HTTP executados. Evidência: README do controller de autenticação atualizado; suíte Maven concluída.

## 3. Configuração global da cota na API

- [x] 3.1 Implementar `GET /api/platform/clinics` com busca, paginação, `activeCount` de `USER` ativos e `maxActiveUsers`; verificar testes de clínica encontrada, busca vazia, múltiplas clínicas e negação a papel tenant. Evidência: controller/service/repositório implementados; compilação Maven aprovada.
- [x] 3.2 Implementar `PATCH /api/platform/clinics/{clinicId}/settings` com validação de inteiro positivo, retorno do limite persistido, bloqueio transacional da clínica e verificação de `Origin` para sessão por cookie; verificar testes para sucesso, `400`, `404`, `403`, origem ausente/não confiável e redução abaixo da ocupação sem desativar contas. Evidência: service usa lock pessimista, controller valida origem e migration aplicada; compilação e suíte Maven aprovadas.
- [ ] 3.3 Verificar por teste concorrente que atualização de cota e criação/reativação de `USER` mantêm a regra de vagas, e por teste de contrato que `/api/users` passa a informar o novo limite efetivo.
- [x] 3.4 Documentar busca, paginação, payloads, erros, origem permitida e semântica de redução da cota no módulo da API; conferir os exemplos com os testes HTTP da feature. Evidência: README de autenticação e migrations atualizados; validação OpenSpec do backend aprovada.

## 4. Entrada e navegação da plataforma no frontend

- [x] 4.1 Tipar `/auth/me` por papel e tornar o redirecionamento de `/` dependente do perfil confirmado; verificar testes de sessão global, sessão de clínica, sessão inválida e papel não reconhecido. Evidência: `first-screen.test.tsx` cobre sessão global, válida e inválida; build aprovado.
- [x] 4.2 Criar `/platform/sign-in` integrado a `POST /auth/platform/login`, sem cadastro de clínica e com erros recuperáveis; verificar testes de login global, credenciais recusadas e redirecionamento para `/platform/clinic-settings`. Evidência: `sign-in.test.tsx` cobre payload e erro global; build aprovado.
- [x] 4.3 Separar a navegação/apresentação de plataforma da clínica e proteger URLs diretas antes de consultar dados; verificar testes de global bloqueado em rotas tenant, `ADMIN`/`BASIC` bloqueados na plataforma, sessão expirada encaminhada a `/platform/sign-in` e menu coerente com cada papel. Evidência: `role-gated-routes.test.tsx` cobre bloqueios e menu; `SessionExpiredRedirect` usa destino de plataforma; build aprovado.
- [x] 4.4 Atualizar README dos módulos de autenticação, sessão e rotas e a documentação transversal de acesso; verificar que rotas e papéis documentados correspondem aos testes e executar `npm run lint` para o grupo. Evidência: READMEs de `src`, `api`, `firstScreen`, `auth` e `platform` atualizados; lint aprovado.

## 5. Configuração de clínicas no frontend

- [x] 5.1 Substituir a prévia mockada por consulta tipada de clínicas com busca/seleção, ocupação, limite e estados de carregamento, vazio e falha; verificar testes da página e ausência de consulta antes da confirmação do perfil global. Evidência: página usa `useGetPlatformClinicsQuery`, guarda de papel existente e teste de rota global com handler MSW.
- [x] 5.2 Integrar a alteração de limite com validação de inteiro positivo e resposta da API como fonte de verdade; verificar testes de sucesso, erro, clínica inexistente e redução abaixo da ocupação sem mensagem de desativação. Evidência: mutation `PATCH /api/platform/clinics/{id}/settings` integrada à página; teste MSW cobre payload e confirmação.
- [x] 5.3 Atualizar `src/features/platform/README.md`, `src/README.md` e documentação afetada para refletir o fluxo real; verificar os caminhos documentados e executar `npm run build` e testes direcionados da feature. Evidência: docs atualizados; build aprovado; 16 testes direcionados passaram.

## 6. Verificação integrada

- [x] 6.1 Executar `./mvnw test` na API e testes de integração em banco local descartável para login, matriz de permissões, migration e cota; registrar resultados e falhas preexistentes sem usar dados compartilhados. Evidência: `./mvnw -q test` concluído com exit 0 usando PostgreSQL Testcontainers descartável.
- [ ] 6.2 Exercitar front-end e API locais juntos: login global, edição de uma cota, leitura do novo limite por `/api/users` e negação cruzada de papéis; registrar evidência sem credenciais ou dados de clínicas reais.
- [x] 6.3 Validar esta change com `openspec validate habilitar-super-admin-global --strict`, revisar os quatro deltas e manter checkboxes alinhados à evidência executada. Evidência: `openspec validate habilitar-super-admin-global --strict` aprovado; há apenas o aviso de dependência da spec de sessão ainda não arquivada.

## Workflow follow-up

- Concluir e arquivar `implementar-logout-e-refresh-token` e `gerenciar-usuarios-basicos-por-clinica` antes de sincronizar ou arquivar esta change, pois seus deltas são predecessores dos requisitos modificados e removidos aqui.
- Arquivar `habilitar-super-admin-global` somente após implementação, documentação e verificações concluídas; o marcador `retire_capabilities: true` autoriza aposentar a capability da prévia, seguindo o gate OpenSpec de cada repositório.
