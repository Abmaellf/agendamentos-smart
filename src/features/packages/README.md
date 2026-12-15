# Feature `packages`

## Objetivo

Permitir que administradores mantenham as definições comerciais de pacotes por
unidade: serviço, sessões, valor total, dias da semana e situação.

## Fluxo atual

`/services/packages` consulta sessão, catálogos de unidade/serviço e
`/api/service-packages`. A página oferece filtros, listagem mestre em tabela,
paginação em um container responsivo amplo, detalhe em modal, criação/edição em
modal e ativação/desativação. As mutations invalidam a tag RTK Query `ServicePackage`,
mantendo a lista atualizada.

Os dias aceitos são `SUNDAY` a `SATURDAY`; a frequência exibida vem do backend
e é derivada do conjunto de dias. O valor é enviado como decimal textual no
formato `0.00`. A interface melhora a experiência de preenchimento, mas o
servidor é a autoridade para papel ADMIN, clínica, unidade, serviço, preço e
imutabilidade.

## Contratos

| Operação         | Endpoint                                  |
| ---------------- | ----------------------------------------- |
| Listar e filtrar | `GET /api/service-packages`               |
| Detalhar         | `GET /api/service-packages/{id}`          |
| Criar            | `POST /api/service-packages`              |
| Editar           | `PATCH /api/service-packages/{id}`        |
| Alterar situação | `PATCH /api/service-packages/{id}/status` |

Não existe exclusão física. Um pacote inativo permanece visível no histórico
administrativo e não pode ser usado em novas contratações.

## Consulta paginada

O contrato esperado pela listagem é uma resposta com `content`, `page`, `size`,
`totalElements`, `totalPages` e `last`. A API irmã atualmente retorna apenas o
envelope legado `{ content }` em `GET /api/service-packages`; o adaptador do
frontend aceita as duas formas e trata o envelope legado como uma única página.
Isso mantém o fluxo compatível durante a transição, mas não cria paginação real
no cliente. A paginação server-side só estará plenamente disponível quando o
backend passar a aplicar `page`/`size` e retornar os metadados.

## Componentes e estados da listagem

`PackagesPage` orquestra filtros aplicados, página, seleção, detalhe modal e
modo do modal de criação/edição. Em telas amplas, a listagem usa um container
mais largo; em telas estreitas, o overflow horizontal fica restrito à tabela.
A apresentação foi dividida em componentes da própria feature:

- `PackageTableFilter`: rascunho e aplicação/limpeza dos filtros;
- `PackageTable`: tabela mestre, seleção e ações administrativas;
- `PackageDetailPanel`: detalhe do pacote em diálogo modal responsivo, com foco
  acessível e ações administrativas;
- `PackageFormModal`: criação e edição no mesmo formulário modal.

`PackageTable` usa `ConfigurableDataTable` de `src/components`, configurando
as colunas `Nome`, `Serviço`, `Unidade`, `Sessões`, `Frequência`, `Valor`,
`Situação` e `Ações`. O componente comum fornece estrutura, estados,
seleção, overflow e paginação sem consultar API ou carregar regras de pacote;
filtros, detalhe, formulário e mutations continuam específicos da feature.

A tela comunica carregamento inicial e atualização, erro com tentativa
novamente, estado vazio, seleção ativa e ações nomeadas. A gestão continua
restrita ao papel `ADMIN`; o frontend apenas apresenta a autorização e a API
permanece a autoridade para escopo, validação e imutabilidade.

## Agendamento por pacote

O botão global `Agendamento de Pacotes` abre o mesmo contexto de agendamento,
com unidade, paciente, pacote, data inicial e horário manual. Para `ADMIN`, a
unidade é escolhida entre as unidades autorizadas da clínica; para `BASIC`, ela
é fixada em `activeUnitId` da sessão. Pacientes e pacotes só são consultados
depois que a unidade efetiva estiver definida e são filtrados por ela. Os dias
do pacote são pré-preenchidos, mas podem ser ajustados apenas para a
contratação. A prévia chama `POST /api/package-appointments/preview` sem
reservar sessões e envia `unitId`; a confirmação chama
`POST /api/package-appointments/confirm` com `unitId`, fingerprint e
`Idempotency-Key`.

Uma célula livre e futura da agenda também abre esse mesmo
`PackageAppointmentDialog`. Nesse caso, `Data inicial`, `Horário` e `Unidade`
começam com o dia, o início da hora e a unidade exibidos na célula. Os campos
continuam editáveis; `ADMIN` pode escolher outra unidade autorizada no modal,
enquanto `BASIC` mantém a unidade da sessão. Trocar a unidade limpa paciente,
pacote e prévia incompatíveis. A data inicial é o limite inferior da recorrência:
a primeira sessão pode ocorrer depois, conforme os dias efetivos do pacote.
Antes de prévia ou confirmação, o modal da célula bloqueia data e hora que já
passaram no fuso da unidade efetiva. A API é responsável pela validação final
e por rejeitar sessões passadas sem gravação parcial.

O frontend usa esses filtros para orientar a seleção, mas a API permanece a
autoridade para validar clínica, unidade, paciente, pacote e permissões. A
validação correspondente no backend é uma dependência da API irmã e não está
presente neste checkout.

A experiência visual do fluxo organiza a contratação em unidade, paciente,
pacote, data inicial, horário, profissional opcional e dias efetivos. A ação
`Gerar prévia` continua sendo não reservante e a confirmação usa os mesmos
adaptadores, fingerprint e chave de idempotência já definidos no contrato. A
interface orienta o preenchimento e os estados de carregamento/erro, mas não é
fonte de autorização, escopo de clínica/unidade ou integridade da contratação.
O seletor de horário apresenta somente horas inteiras entre `07:00` e `20:00`,
sem intervalos de meia hora; a API continua sendo a autoridade final para
validar o horário recebido.
Em viewport estreita, os campos se reorganizam em uma coluna e as ações do
topbar permanecem acessíveis sem exigir uma rota ou contrato alternativo.

O backend gera exatamente a quantidade de sessões percorrendo os dias efetivos
no fuso da unidade, reutiliza as regras do agendamento manual e grava uma
contratação com snapshot imutável. Feriados, funcionamento e bloqueios de
calendário não são consultados nesta etapa e ficam para uma especificação
futura.

## Limites da gestão administrativa

O cadastro administrativo não seleciona paciente nem cria agendamentos. A
contratação é iniciada pelo topbar e não altera a definição administrativa do
pacote.

## Verificação desta implementação

Em 2026-11-14 foram aprovados `npm run lint` e os testes Vitest da página,
schema, topbar e sidebar (24 cenários). `npm run build` alcança a checagem dos
arquivos desta feature sem erro próprio, mas permanece bloqueado por três
fixtures legadas incompatíveis com o tipo atual de `Appointment` em
`CardDay/index.tsx` e `legacy-calendar-components.test.tsx`. Esses arquivos
não foram modificados por esta feature.
