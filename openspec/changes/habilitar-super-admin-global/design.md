# Design

## Context

Ver `proposal.md` e os quatro deltas. No frontend, `/platform/clinic-settings` já possui guarda por papel, mas renderiza valores locais; `/sign-in` e `/` encaminham sessões à agenda. O perfil tipado exige dados de clínica, e o menu compartilhado ainda apresenta elementos da clínica a um papel global.

Na API irmã, `UserRole` contém somente `ADMIN` e `USER`; `USERS` exige clínica e unidade, e a migration mais recente observada é `V019`. `AuthenticationController` e o perfil assumem esses vínculos. `User.getAuthorities()` daria `ROLE_USER` a qualquer novo papel não tratado; `SecurityConfiguration` termina com `anyRequest().authenticated()`. A cota já está em `Clinic.maxActiveUsers`, e `UserCapacityService` bloqueia a clínica durante criação ou reativação. O repositório da API tem seu próprio gate OpenSpec.

## Goals / Non-Goals

**Goals:**

- Fazer o papel global existir sem tenant implícito e sem herdar permissões de clínica.
- Usar o limite já persistido e a mesma serialização de vagas da API.
- Entregar uma entrada e uma navegação de plataforma que não dependam do perfil de clínica.

**Non-Goals:**

- Criar um painel genérico de operação de clínicas ou acesso global a prontuários, pacientes e agendas.
- Criar usuários globais pela interface ou inserir senha de bootstrap em SQL, seed, repositório ou log.

## Decisions

### Evoluir a tabela de usuários para dois formatos válidos de conta

A próxima migration disponível após `V019` adicionará `SUPER_ADMIN_GLOBAL` ao domínio de `USERS` e trocará as restrições de papel/vínculo: contas globais terão `clinic_id` e `clinic_unit_id` nulos; `ADMIN` e `USER` continuarão exigindo ambos. O modelo e a validação de persistência refletirão a mesma regra, sem mudar vínculos existentes. A autoridade da conta global será somente `ROLE_SUPER_ADMIN_GLOBAL`, sem `ROLE_ADMIN` ou `ROLE_USER`. Isso permite reutilizar a autenticação e o ciclo de sessão sem inventar uma clínica técnica ou conceder acesso operacional por herança.

O primeiro acesso será criado por comando administrativo executado pelo operador da API, com login e senha fornecidos em tempo de execução por canal seguro, hash pelo codificador já usado e tratamento idempotente do login. A migration altera apenas estrutura; não contém credenciais. Uma conta criada pelo cadastro público ou por `ADMIN` não pode escolher o papel global. Como alternativa, inserir um usuário global diretamente em SQL exigiria distribuir hash e procedimento manual propensos a erro; por isso não é o fluxo escolhido.

### Separar a entrada global e tipar a sessão por papel

`POST /auth/platform/login` receberá o mesmo par `login`/`password`, mas verificará papel global e estado ativo antes de emitir os cookies existentes. `POST /auth/login` continuará exclusivo das contas de clínica. Refresh e logout reutilizarão o ciclo atual; `/auth/me` admitirá o papel global e responderá sem tenant ou unidade para ele. No frontend, o perfil será uma união por papel, mantendo `tenantId`/`activeUnitId` obrigatórios apenas para a agenda. `/` consultará a API e encaminhará `SUPER_ADMIN_GLOBAL` para `/platform/clinic-settings`, `ADMIN`/`BASIC` para `/appointments` e sessão inválida para `/sign-in`. A rota de login global será `/platform/sign-in` e não oferecerá cadastro de clínica.

Reutilizar apenas `/sign-in` faria o login bem-sucedido e a entrada inicial atuais abrirem a agenda para a conta global. O endpoint separado também evita emitir uma sessão nova para uma conta de clínica que tenha enviado credenciais à entrada da plataforma.

### Fechar a autorização por famílias de rotas na API

`/api/platform/**` exigirá `ROLE_SUPER_ADMIN_GLOBAL`. Os endpoints de dados e operação de clínica, inclusive rotas legadas fora de `/api`, exigirão `ROLE_ADMIN` ou `ROLE_USER` conforme suas permissões atuais; a regra final não poderá aceitar qualquer papel apenas por estar autenticado. `/auth/me`, refresh e logout aceitarão as sessões válidas aplicáveis. Testes de autorização cobrirão cada família de endpoints para evitar que a nova role alcance serviços que desreferenciam clínica ou unidade. A guarda do frontend só evita renderização e requests prematuros.

Adicionar apenas um matcher para `/api/platform/**` deixaria o papel global atravessar o fallback atual `anyRequest().authenticated()` e possivelmente alcançar serviços tenant. Essa opção foi descartada.

### Reutilizar a cota por clínica com contrato global explícito

`GET /api/platform/clinics` fornecerá busca e paginação com itens `{ id, name, activeCount, maxActiveUsers }`. `activeCount` é a contagem de `USER` ativos, inclusive o atendente inicial. A consulta não retornará dados operacionais da clínica. `PATCH /api/platform/clinics/{clinicId}/settings` receberá `{ maxActiveUsers }` e retornará o mesmo resumo atualizado; valor não inteiro ou não positivo será rejeitado, e clínica inexistente produzirá `404`. A interface mostrará estados de carregamento, vazio e erro, e atualizará o limite somente com o valor confirmado pela resposta.

Como os cookies de produção podem usar `SameSite=None`, a mutação global verificará `Origin` contra as origens autorizadas para a aplicação, rejeitando origem ausente ou não confiável antes de alterar dados. O frontend enviará a requisição com credenciais pelo fluxo HTTP existente. A lista de CORS sozinha não será tratada como autorização da mutação.

A mutação bloqueará a linha da clínica como a criação e a reativação já fazem. Redução abaixo da ocupação atual será persistida, sem desativar contas; a regra existente de vagas impedirá novas criações e reativações até `activeCount < maxActiveUsers`. Isso segue a preservação de contas acima da cota prevista na change predecessora. Rejeitar a redução exigiria desativar contas antes do ajuste e não foi escolhido.

### Evoluir a prévia sem misturar navegação de clínica

A rota existente trocará campos mockados por seleção de clínica, cota real e ação de salvar conectadas à API. O frontend consultará o perfil antes da lista, esconderá destinos tenant da sessão global e terá apresentação de plataforma sem nome ou unidade fictícios. Em expiração de sessão numa rota de plataforma, o destino será `/platform/sign-in`. A rota `/configuration` continuará como configuração operacional de clínica. Os deltas removem os requisitos da capability de prévia e a aposentam, substituindo-a por `platform-global-access` e `platform-clinic-settings`; não se cria uma segunda rota de configuração.

## Risks / Trade-offs

- [Migration altera nulidade e checks de `USERS`] → aplicar a mudança expansiva em ambiente descartável com dados legados representativos e testar que contas tenant continuam válidas.
- [Novo papel alcança endpoint tenant esquecido] → inventariar rotas da API e testar acesso permitido e negado por família, inclusive rotas legadas.
- [Versões de frontend e API convivem durante implantação] → publicar migration e API antes da interface; manter respostas tenant compatíveis e mostrar erro recuperável quando o contrato global ainda não estiver disponível.
- [Atualização da cota concorre com criação/reativação] → usar o bloqueio da clínica existente em todas as operações que consomem vaga ou mudam o limite.
- [Conta global perde acesso por falha de bootstrap] → validar o procedimento em ambiente local/CI, sem expor segredo em saída ou arquivos versionados.
- [Deltas dependem de changes ainda não arquivadas] → concluir e arquivar `implementar-logout-e-refresh-token` e `gerenciar-usuarios-basicos-por-clinica` antes de sincronizar ou arquivar esta change; até lá, `validate --strict` pode informar que a spec base de um delta ainda não existe.

## Migration Plan

1. Criar a change correspondente no repositório da API antes de editar seu código; confirmar a próxima versão Flyway disponível e os contratos atuais.
2. Implementar e testar a migration em banco descartável, depois a role, a autenticação, as fronteiras de autorização e os endpoints globais.
3. Validar o provisionamento administrativo em ambiente controlado. A execução em ambiente compartilhado e a definição da credencial ficam com o operador autorizado.
4. Integrar o frontend à API, testar entrada, guardas, consulta e alteração da cota; publicar a API antes do frontend.
5. Em rollback do frontend, voltar à interface anterior sem descartar a coluna de cota. Em rollback da API, não apagar contas globais nem reverter a migration com perda de dados; restaurar a versão anterior somente após verificar compatibilidade com o esquema expandido.
