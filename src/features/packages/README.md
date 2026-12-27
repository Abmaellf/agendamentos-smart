# Feature `packages`

## Objetivo

Permitir que administradores mantenham as definições comerciais de pacotes por
unidade: serviço, sessões, valor total, dias úteis, política de edição dos dias
no agendamento e situação. Na criação, a definição pode ser replicada para
outras unidades autorizadas.

## Fluxo atual

`/services/packages` consulta sessão, catálogos de unidade/serviço e
`/api/service-packages`. A página oferece filtros, listagem mestre em tabela,
paginação em um container responsivo amplo, detalhe em modal, criação/edição em
modal e ativação/desativação. As mutations invalidam a tag RTK Query `ServicePackage`,
mantendo a lista atualizada.

Novas definições aceitam apenas `MONDAY` a `FRIDAY`, sem repetição. A frequência
é a quantidade de dias selecionados e não pode superar o total de sessões. O
valor é enviado como decimal textual no formato `0.00`. O campo `Descrição` é
somente leitura e mostra uma prévia de
`<SESSÕES>-<SERVIÇO>-<FREQUÊNCIA>-<DIAS ABREVIADOS>-<CÓDIGO DA UNIDADE>`, por
exemplo `10-FISIOTERAPIA-2-SEG E SEX-001`. O código vem do catálogo de unidades;
sem ele, o formulário informa o problema e impede salvar. O frontend não envia
nome ou descrição livres: a API deve gerar e devolver a descrição persistida.

O checkbox `Permitir edição dos dias da semana no agendamento` inicia
desmarcado. Quando marcado, permite escolher outros dias úteis ao contratar o
pacote; quando desmarcado, os dias configurados ficam fixos. A política é
enviada como `allowWeekDayEdit` e reapresentada no detalhe e na edição. A
resposta da API deve trazer a política explicitamente, inclusive para pacotes
antigos, cuja ausência histórica equivale a permissão. Se o campo faltar na
resposta, a gestão informa que a política está indisponível e impede editar sem
presumir seu valor.

Na criação, `Replicar para outras unidades` mostra apenas destinos do catálogo
autorizado, exclui a origem e exige ao menos um destino marcado. Destinos sem
código ficam desabilitados. Desmarcar a opção limpa a seleção; mudar a origem
retira essa unidade dos destinos. O formulário envia os IDs selecionados em
`replicateToUnitIds` e uma chave `Idempotency-Key` para o `POST`. Em caso de erro,
o formulário e a chave são preservados para tentar novamente com os mesmos
dados. A API deve validar autorização, gerar a descrição de cada cópia com o
código do destino e persistir o conjunto de modo atômico e idempotente. A
replicação não aparece na edição.
Se a resposta de sucesso não confirmar exatamente os destinos solicitados,
a interface informa a divergência e orienta conferir a lista antes de tentar
novamente, pois uma gravação parcial ou uma API incompatível não pode ser
descartada pelo navegador.

Pacotes antigos continuam consultáveis com nome e descrição históricos. Dias
de sábado ou domingo já gravados aparecem na edição, mas só podem ser removidos
por uma ação explícita; o formulário não aceita salvá-los nas novas regras.
Correções em pacotes já utilizados dependem da regra de imutabilidade da API.

## Contratos

| Operação         | Endpoint                                  |
| ---------------- | ----------------------------------------- |
| Listar e filtrar | `GET /api/service-packages`               |
| Detalhar         | `GET /api/service-packages/{id}`          |
| Criar            | `POST /api/service-packages` com `Idempotency-Key` |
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
as colunas `Descrição`, `Serviço`, `Unidade`, `Sessões`, `Frequência`, `Valor`,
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
do pacote são pré-preenchidos e só podem ser ajustados na contratação se
`allowWeekDayEdit` permitir. Sábado e domingo não ficam disponíveis para novas
contratações. A prévia chama `POST /api/package-appointments/preview` sem
reservar sessões e envia `unitId`; a confirmação chama
`POST /api/package-appointments/confirm` com `unitId`, fingerprint e
`Idempotency-Key`.
Para repetir uma confirmação após resposta perdida ou prévia stale, o diálogo
mantém a mesma chave para o mesmo conjunto de dados e cria outra quando os
dados mudam.

Uma célula livre e futura da agenda também abre esse mesmo
`PackageAppointmentDialog`. Nesse caso, `Data inicial`, `Horário` e `Unidade`
começam com o dia, o início da hora e a unidade exibidos na célula. Os campos
continuam editáveis; `ADMIN` pode escolher outra unidade autorizada no modal,
enquanto `BASIC` mantém a unidade da sessão. Trocar a unidade limpa paciente,
pacote e prévia incompatíveis. A data inicial é o limite inferior da recorrência:
a primeira sessão pode ocorrer depois, conforme os dias efetivos do pacote.
O campo `Data inicial` é controlado e exibe `dd/MM/yyyy`, inserindo as barras
durante a digitação e rejeitando datas civis impossíveis. O estado técnico
continua em `yyyy-MM-dd`, que é o valor usado nas validações, na prévia e nos
payloads; a máscara não altera o contrato da API.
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
As datas exibidas no resumo e na lista da prévia são localizadas para o padrão
pt-BR (`dd/MM/yyyy`); os valores técnicos enviados e recebidos pelo contrato
continuam em ISO (`yyyy-MM-dd`).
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

## Integração e verificação

Os testes locais da gestão cobrem prévia da descrição, validação de sessões e
dias, replicação seletiva, chave de idempotência no reenvio, falta de código da
unidade e correção explícita de pacote legado. Eles usam respostas simuladas.
A API irmã ainda precisa fornecer `code` no catálogo de unidades,
`allowWeekDayEdit` explícito nas consultas e os contratos de geração da
descrição e replicação no cadastro. Até essa integração, o cadastro com unidade
sem código disponível fica bloqueado pela interface.
