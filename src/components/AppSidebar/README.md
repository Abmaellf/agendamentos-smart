# Menu lateral da área interna

## Objetivo

Oferecer uma única navegação responsiva para as rotas internas da aplicação.

## Comportamento entregue

- em telas a partir de `981px`, a barra lateral fica persistente ao lado do conteúdo;
- no modo desktop, o botão de recolhimento reduz a barra a uma coluna de ícones;
  os rótulos continuam disponíveis por acessibilidade e `title`, e o mesmo
  botão permite expandi-la novamente;
- abaixo desse breakpoint, o mesmo menu é um painel lateral aberto por controle nomeado;
- Escape, o controle de fechamento e uma navegação disponível fecham o painel compacto;
- o layout bloqueia temporariamente a rolagem do documento e devolve o foco ao acionador;
- Serviços apresenta o submenu navegável Serviços oferecidos, que leva a
  `/services/offerings`, e Pacotes, que leva a `/services/packages`; Relatórios
  e Financeiro continuam comunicando `Em breve` sem rota;
- a entrada `Usuários` aparece somente após confirmação de perfil `ADMIN` e
  leva a `/users`; a entrada `Configuração global da clínica` aparece somente
  para perfil `SUPER_ADMIN_GLOBAL` e leva a `/platform/clinic-settings`;
- para sessões `BASIC`, o menu oculta Importar pacientes e agendamentos,
  Profissionais, Configurações, Serviços e Financeiro; essa ocultação é apenas
  de apresentação e não substitui a autorização das rotas ou da API;
- `/configuration` permanece como destino operacional separado da prévia global;
- o card de rodapé é apenas informativo, sem link ou ação de domínio.

## Limites

As entradas disponíveis refletem as rotas entregues. Serviços oferecidos e
Usuários são gestões administrativas exclusivas de `ADMIN`; a API continua
sendo a autoridade para autorização, cota e integridade. A prévia global possui
campos mockados sem persistência e não está disponível a identidades reais nesta
etapa. Pacotes é gestão administrativa e não inicia
contratação ou agendamento automático, que pertencem à SPEC 02. A marca é
textual/CSS nesta change; nenhum asset novo é usado.
