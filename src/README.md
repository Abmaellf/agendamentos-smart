# Código-fonte da aplicação

## Objetivo do módulo

Concentrar a SPA React: bootstrap, providers, rotas, páginas, integração HTTP, estado compartilhado, componentes e estilos.

## Responsabilidades e funcionalidades existentes

- montar `App` no DOM;
- compor providers globais;
- declarar rotas públicas e internas;
- montar a casca interna com topbar compartilhado, menu lateral responsivo, modo desktop recolhível para ícones e destinos explicitamente indisponíveis;
- oferecer telas de autenticação, agenda, pacientes, importação administrativa
  de pacientes/agendamentos, Serviços oferecidos, pacotes, gestão administrativa
  de usuários básicos, configuração global protegida e placeholders de
  profissional/configuração;
- integrar com a API definida por `VITE_API_URL`.

O código de domínio fica em `src/features/`; atualmente `appointments`,
`session`, `patients`, `imports`, `packages` e `services` possuem fronteiras
próprias.
`users` e `platform` também possuem fronteiras próprias.
`src/page/`, `src/api/` e `src/context/` conservam somente módulos legados ainda
não migrados.

## Dependências internas e externas

- internas: todos os submódulos descritos abaixo;
- externas: React, React DOM, React Router, RTK Query, Axios, Tailwind, Radix, Zod e bibliotecas auxiliares;
- módulos relacionados: configurações Vite/TypeScript na raiz e `data.json` para simulação local.

## Pontos de entrada e fluxos de entrada

- `main.tsx`: entrada do bundle e montagem de `App`;
- `App.tsx`: composição de cookies, contexto, store RTK, roteador, metadados e notificações;
- `Router.tsx`: entrada de navegação para todas as páginas e para a casca interna com `AppTopbar`/`AppSidebar`;
- `/imports/patients-appointments`: upload administrativo de XLSX processado
  pela API, com defaults e resumo por linha;
- `/users`: gestão de contas `USER` para o `ADMIN` da clínica, com autorização
  e cota efetiva decididas pela API;
- `/platform/sign-in`: entrada exclusiva do perfil `SUPER_ADMIN_GLOBAL`;
- `/platform/clinic-settings`: consulta e alteração da cota de `USER` ativos por clínica;
- `env.ts`: validação antecipada da URL da API;
- `globals.css`: estilos Tailwind efetivamente carregados.

Fluxo principal: `main.tsx` → `App.tsx` → providers → `Router.tsx` → `AppLayout`/`AppTopbar`/`AppSidebar` → página → componente/contexto/API.

## Arquivos críticos

| Caminho         | Papel                    |
| --------------- | ------------------------ |
| `App.tsx`       | Raiz de composição       |
| `Router.tsx`    | Contrato de rotas        |
| `env.ts`        | Contrato de configuração |
| `_layout/`      | Cascas das rotas         |
| `components/AppTopbar/` | Ações globais, data e hamburger das rotas internas |
| `components/AppSidebar/` | Navegação lateral responsiva das rotas internas |
| `page/`         | Fluxos de tela           |
| `api/` e `lib/` | Integração externa       |
| `context/`      | Estado compartilhado     |

## Regras próprias do módulo

- Toda feature deve distinguir estado implementado de requisito planejado e apontar para `docs/Requisitos do MVP.md` quando aplicável.
- Dados de clínica devem ser isolados por `tenantId`; fluxos operacionais devem aceitar `unitId`, usando a unidade padrão no primeiro MVP.
- Rotas internas exigirão sessão válida, e-mail confirmado e troca da senha temporária antes do uso normal.
- Permissões de `ADMIN` e `BASIC` controlam a interface, mas também precisam ser verificadas pelo adaptador/API.
- Importações validam extensão e tamanho no navegador somente como conveniência;
  autorização, tenant, formato e integridade permanecem server-side.
- Estado remoto deve passar por endpoints tipados do RTK Query; componentes e páginas não devem acessar Axios nem o arquivo de mock diretamente.
- Entidades e estados de agendamento devem possuir contratos canônicos, sem strings ou formas redefinidas por tela.
- A navegação interna usa marca textual e CSS no `AppSidebar`; esta change não adiciona nem importa assets de marca locais.

## Observações técnicas e débitos

- `StrictMode` está comentado em `main.tsx`.
- O provider de agenda envolve também a área pública.
- Não existe error boundary, rota 404 ou guarda global de autenticação.
- A divisão por feature está em adoção; `appointments` e `patients` são os
  módulos de domínio migrados, enquanto outras áreas ainda são legadas.
- Veja `docs/Arquitetura do Sistema.md` para riscos e regras oficiais.
- As regras acima ainda não estão implementadas de forma transversal no commit atual.
