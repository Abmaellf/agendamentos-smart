# Layouts de rota

## Objetivo do módulo

Fornecer estruturas visuais compartilhadas para rotas de autenticação e para a área interna.

## Responsabilidades e funcionalidades existentes

- `AuthLayout`: divide a tela em apresentação da clínica e conteúdo de login/cadastro;
- `AppLayout`: monta o `AppTopbar`, o menu lateral persistente em telas amplas, o modo recolhido somente por ícones e o painel lateral acionável em telas compactas, delegando a página ao `Outlet`.

## Dependências internas e externas

- internas: `components/AppTopbar`, `components/AppSidebar`, estados de data e unidade da agenda na casca e páginas montadas pelo Router;
- externas: React e `react-router-dom`;
- módulos relacionados: `src/Router.tsx`, `src/page/auth` e páginas internas.

## Pontos de entrada e fluxos de entrada

`Router.tsx` seleciona um layout sem caminho próprio. O layout renderiza elementos comuns e delega a página filha ao `Outlet`.

## Arquivos críticos

- `auth.tsx`: moldura das rotas `/sign-in` e `/sign-up`;
- `app.tsx`: moldura de `/appointments`, `/paciente`, `/doctor` e `/configuration`;
- `app-shell-context.tsx`: estado local da data usada pelo topbar e pela agenda.
- `agenda-unit-context.tsx`: consulta a sessão e o catálogo autorizado, compartilha a unidade exibida entre topbar e agenda e reinicia a escolha quando a identidade da sessão muda.

## Regras próprias do módulo

- O layout interno deve funcionar como guarda central: validar sessão, e-mail confirmado e contexto de `tenantId` antes de renderizar páginas privadas.
- Usuário com senha temporária deve ser direcionado ao fluxo obrigatório de troca de senha antes da área interna.
- Na rota `/appointments`, `ADMIN` pode escolher uma unidade autorizada da própria clínica para visualizar a agenda. A escolha é local à casca e não altera `activeUnitId` da sessão ou outros fluxos; `BASIC` mantém sua unidade fixa.
- Navegação deve considerar as permissões de `ADMIN` e `BASIC`, sem tratar a ocultação visual como autorização suficiente.
- Logout deve encerrar a sessão e impedir o retorno a conteúdo privado pelo histórico do navegador.

## Observações técnicas e débitos

- `AppLayout` não valida autenticação; todas as rotas filhas são acessíveis diretamente.
- O estado da sidebar e a abertura do painel lateral compacto são locais do layout; o topbar fornece o hamburger, bloqueia a rolagem temporariamente, responde a Escape e restaura o foco ao acionador.
- Em `/platform/*`, o topbar não consulta a sessão operacional da agenda nem
  apresenta busca/data/agendamento da clínica. A página global mockada usa a
  casca, mas sua rota e menu são guardados pelo perfil `SUPER_ADMIN_GLOBAL`.
- A data exibida pelo topbar é estado local da casca, não é persistida e é consumida pela agenda quando a rota `/appointments` está ativa.
- A unidade exibida na agenda também é estado local. A lista usa `/api/units` no contexto da sessão; a API continua responsável por autorizar `unitId` em cada operação.
- O provider de tema Tailwind aparece somente em comentário e não é montado aqui.
