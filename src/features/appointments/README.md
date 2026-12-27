# Feature `appointments`

## Objetivo

Concentrar a entidade `Appointment` e todo o fluxo de consulta, criação e
apresentação da agenda semanal. A feature é o único módulo de agendamentos do
front-end.

## Convenção de nomenclatura

- `Appointment`: singular para uma entidade ou registro individual;
- `appointments`: plural para a feature, coleções, queries e caminhos de rota;
- `AppointmentsPage`: página que apresenta uma coleção de agendamentos;
- `createAppointment`: mutação que cria um registro;
- `useGetAppointmentsQuery`: consulta RTK Query que retorna uma coleção.

O caminho externo de agenda é `/api/appointments` para consulta e criação.

Na matriz semanal, a data selecionada para navegação e a data corrente são
estados visuais distintos: somente a coluna cuja data é hoje recebe o rótulo e
a tarja de `Hoje`; selecionar uma data diferente mantém apenas o destaque de
navegação. As linhas horizontais da grade atravessam todas as colunas, inclusive
a coluna de hoje e quando ela também está selecionada.

O topbar também expõe “Agendamento de Pacotes”. A contratação usa o modal da
feature irmã `packages`; as definições administrativas não alteram o fluxo
manual desta feature.

## Estrutura

```text
appointments/
├── api/          # chamadas HTTP tipadas
├── components/   # componentes específicos da feature
├── model/         # schemas, transformações e mensagens de domínio
├── pages/         # composição da rota /appointments
└── __tests__/     # testes unitários e de integração
```

Os contratos TypeScript compartilhados da feature ficam em
`src/@types/appointment.ts`.

## Fluxo principal

`/appointments` → `AppointmentsPage` → hooks RTK Query → endpoints injetados
em `baseApi` → `axiosBaseQuery` → API.

A página consome a data compartilhada pela casca, calcula o intervalo semanal,
apresenta carregamento, erro e estado vazio e distribui os registros nos cinco
dias úteis em uma matriz com régua de 07:00 a 20:00. O `AppTopbar` fornece a navegação temporal e a ação de agendamento por pacote. O
`CreateAppointmentDialog` mantém a implementação de criação manual e usa
`FormField` e `SearchableSelect` compartilhados para a apresentação acessível
dos controles de catálogo. Para a criação manual, Unidade é o contexto do
catálogo de Paciente: `ADMIN` seleciona a unidade primeiro, o catálogo de
pacientes é consultado com essa unidade e a troca de unidade limpa a seleção
anterior. Paciente, unidade, serviço e profissional podem ser localizados por
trecho do nome no dropdown; essa filtragem ocorre localmente sobre o catálogo
já carregado e não cria chamadas por tecla. O catálogo e o vínculo entre
paciente e unidade continuam sob autoridade da API; o frontend apenas orienta
o fluxo e envia os IDs selecionados.
A unidade do usuário `BASIC` é inicializada a partir de `activeUnitId`, fica
visível porém sem edição e só pode ser enviada quando estiver presente no
catálogo autorizado pela API. `ADMIN` mantém a seleção editável entre as
unidades retornadas. Essa regra visual não substitui o escopo e a autorização
aplicados pelo backend.
A unidade exibida na agenda é escolhida no topbar apenas por `ADMIN`, entre as
unidades retornadas por `/api/units` para a clínica autenticada. A seleção
começa em `activeUnitId` quando ela consta no catálogo, mantém a data visível e
refaz `GET /api/appointments` com o `unitId` escolhido. Enquanto a nova consulta
carrega ou falha, cartões e ações da unidade anterior não aparecem no novo
contexto. O fuso da unidade escolhida orienta a ação da hora corrente. Para
`BASIC`, a agenda continua limitada a `activeUnitId` e não mostra o seletor.
Essa escolha de visualização é temporária e não altera a unidade da sessão nem
as escolhas próprias dos diálogos de criação manual e por pacote; a autorização
do `unitId` permanece com a API.
A consulta de agenda só inicia após a sessão e, para `ADMIN`, após a validação
da unidade no catálogo. O diálogo usa `skip` enquanto
fechado e a mutação de criação invalida
`Appointment/LIST`, fazendo a semana visível ser consultada novamente.

### Agendar pacote pela célula

Cada célula de hora livre e futura da agenda semanal ou diária compacta oferece
um botão com nome acessível contendo dia, hora e unidade exibida. A hora só é
livre se nenhum agendamento retornado ocupar parte de sua faixa real de 60
minutos; a altura ampliada de um cartão não altera essa verificação. A ação não
aparece para a hora já iniciada no fuso da unidade nem enquanto a consulta da
agenda carrega ou falha. Cartões e o botão `+` da hora corrente mantêm suas
ações próprias.

Ao passar o mouse ou focar uma célula elegível, o botão exibe uma affordance
visual circular com `+`; células ocupadas, passadas ou indisponíveis não exibem
essa ação.

O botão abre `PackageAppointmentDialog` com `Data inicial` igual ao dia da
célula, `Horário` igual ao início da hora e `Unidade` igual à unidade da agenda.
Os campos continuam editáveis conforme o papel da pessoa. A troca de unidade,
data ou sessão exibida fecha o modal da célula e invalida seu contexto. A
prévia e a confirmação usam os valores efetivos do formulário; uma confirmação
bem sucedida invalida `Appointment/LIST` para atualizar a agenda. A API continua
responsável por autorização, conflitos e validação definitiva de horários.

O diálogo de pacote é compartilhado pela entrada da célula e pelo topbar. Ao
selecionar um pacote, ele carrega os dias configurados e exige uma política
`allowWeekDayEdit` explícita na resposta: `false` deixa os dias fixos; `true`
permite alterá-los somente para a contratação atual. Sábado e domingo não
podem ser escolhidos, e a prévia fica indisponível se a frequência efetiva
superar o total de sessões ou se o pacote recebido já for incompatível com as
regras de dias úteis. Resposta sem política impede a prévia e informa a
incompatibilidade, sem presumir uma permissão. Trocar pacote, unidade ou dias
descarta a prévia anterior. Quando a API retorna `STALE_PACKAGE_PREVIEW` na
confirmação, o diálogo descarta a prévia, atualiza o catálogo e pede nova
simulação. Ao repetir a confirmação dos mesmos dados após uma resposta perdida
ou stale, reutiliza a mesma chave de idempotência; dados diferentes recebem
outra chave. Outros erros retornados são apresentados no diálogo. Essas
verificações locais orientam a pessoa, enquanto a API precisa revalidar a
política e os dias antes de criar qualquer agendamento.

### Apresentação mobile

Na rota `/appointments`, a viewport compacta apresenta uma data por vez. O
topbar usa navegação diária (`Dia anterior`/`Próximo dia`) e mantém a seleção
direta de data; a viewport ampla continua usando navegação semanal. No mobile,
a pesquisa global, `Hoje`, o agendamento manual `Agendar` e o seletor
`Semana`/`Dia`/`Lista` não são exibidos nessa rota. `Agendamento de Pacotes`,
notificações, perfil e menu lateral continuam acessíveis. Essa diferença é
somente de apresentação e não altera a autorização ou os contratos da API.
O seletor de unidade também permanece acessível no topbar compacto para `ADMIN`,
reorganizado sem sobrepor a navegação do dia.
O calendário mobile mantém uma única coluna com a régua de horários afixada na
lateral da matriz durante a rolagem e remove o bloco decorativo grande do
calendário do cabeçalho. A régua mobile usa 60 px para preservar uma faixa
fixa legível para os horários de `07:00` a `20:00`, enquanto a coluna de
agendamentos mantém sua própria rolagem horizontal. A legenda fica recolhida
no botão `Status`, que permanece fixo no canto inferior direito da área visível
da agenda, com formato totalmente arredondado e espaço inferior reservado na
matriz para não cobrir cartões ou a régua. Ao abrir, apresenta amarelo
(`AGENDADO`/`REAGENDADO`), azul (`ATENDENDO`), verde
(`FINALIZADO`), grafite (`CANCELADO`) e vermelho (`FALTA`) com rótulo e
descrição, sem filtrar ou alterar agendamentos. A legenda desktop continua
expandida e fixa conforme sua composição vigente.

### Iniciar atendimentos da hora corrente

Cada combinação de dia e hora da agenda permanece sem linha roxa no estado
normal, enquanto o hover verde continua atravessando toda a linha da hora. Ao
posicionar o mouse sobre uma célula específica, ela recebe uma borda `solid` de
`1px` na cor `#6F3CFF`; as demais células permanecem sem essa borda. O
destaque desaparece ao sair, sem iniciar atualização ou chamada HTTP. Na hora
 corrente, a área pode abranger a altura efetiva dos cartões simultâneos.

Para evitar que a grade horizontal ou um cartão cubra parte do destaque, a
borda roxa é renderizada por uma camada única no nível da matriz, acima dos
divisores e dos cartões. Essa camada usa a combinação de data/hora em hover e a
geometria das linhas visuais para posicionar os quatro lados da célula; ela é
somente visual (`pointer-events: none`) e não altera a área de clique da célula
nem a interação com o cartão.

O botão circular `+` fica no canto inferior direito desse agrupamento, usando
`border-radius: 50%` e sem diagonal ou área triangular adicional. O controle
mantém nome acessível, foco por teclado e os estados de abertura/carregamento;
ao ser apenas aberto, não altera dados. A hora é calculada pelo fuso IANA
retornado no catálogo da unidade, e não pelo fuso do navegador; a atualização
do relógio ocorre periodicamente e ao retornar para a aba.

`Iniciar todos` envia uma única chamada `POST
/api/appointments/start-current-hour` com apenas `unitId` e `hourStart` em
ISO-8601. A API irmã é a autoridade para confirmar a presença e transformar
`AGENDADO` e `FALTA` em `ATENDENDO` na faixa semiaberta da hora. Isso inclui
faltas porque a confirmação explícita indica que o paciente está presente no
local. Estados `CANCELADO`, `FINALIZADO` e os demais estados não elegíveis são
preservados e aparecem nas contagens de ignorados.

A opção fica desabilitada sem registros elegíveis ou durante o envio. Sucesso
fecha a opção e atualiza a consulta da semana; falhas de domínio ou rede são
mostradas sem atualização otimista e sem chamadas individuais. `Escape` fecha
a opção e devolve o foco ao botão `+`; a troca da semana, da unidade ou da
faixa corrente também fecha uma opção aberta.

O botão `+` abre a ação `Iniciar todos` em uma superfície do `Popover` renderizada
em portal, fora do contêiner que possui `overflow` da matriz. Assim, o rótulo
completo permanece visível na primeira e na última faixa horária, nas bordas
laterais e quando há cartões simultâneos. Abrir a superfície não envia
requisição; somente a confirmação dispara a chamada coletiva única descrita
acima. A superfície fecha com `Escape`, clique fora ou após a confirmação, e o
foco retorna ao botão `+` quando o fechamento ocorre pelo teclado.

Ao selecionar um cartão da agenda, `AppointmentsPage` abre o modal de detalhes
do paciente. O modal apresenta os dados disponíveis no contrato de
`Appointment`, permite fechar pelo controle, por `Escape` ou pelo overlay e
mantém recursos ainda não entregues desabilitados com a indicação `Em breve`.
Telefone, e-mail, nascimento, sala, observações, cadastro completo, edição e
conclusão manual permanecem fora do escopo deste incremento.

### Status do atendimento

O modal apresenta os estados com o seguinte mapeamento:

- `AGENDADO`: `Aguardando atendimento`;
- `ATENDENDO`: `Em atendimento`;
- `CANCELADO`: `Cancelado`;
- `FALTA`: `Falta`;
- `FINALIZADO`: `Atendida`.

Enquanto o status for `AGENDADO`, `Iniciar atendimento` envia
`PATCH /api/appointments/{id}/status` com `ATENDENDO` e `Cancelar agendamento`
envia o mesmo endpoint com `CANCELADO`. O frontend não faz atualização
otimista: mantém o status confirmado pela API, invalida a lista após sucesso e
exibe o erro de domínio ou de rede no próprio modal.

`FALTA` é uma decisão autoritativa da API. O monitoramento do backend avalia o
horário absoluto do agendamento e, dez minutos após o início, altera para
`FALTA` quando não houve confirmação de `ATENDENDO`; a agenda retorna esse
estado nas consultas subsequentes. Se `ATENDENDO` já foi confirmado antes do
limite, o monitoramento não converte o agendamento.

O monitoramento do backend também altera `ATENDENDO` para `FINALIZADO` quando
completados 55 minutos desde `startsAt`. O frontend apresenta `FINALIZADO` como
`Atendida` e não envia a conclusão por conta própria.

### Tarja de estados da agenda

A agenda exibe uma tarja compacta com cinco grupos semânticos — aguardando
atendimento, em atendimento, atendida, cancelado e falta — preservando as cores e descrições
apresentadas nos cartões. A tarja permanece fixa no rodapé visível da área de
conteúdo, inclusive durante a rolagem até o horário `20:00`, com fundo opaco e
sombra. A largura respeita a sidebar em viewport ampla e ocupa a área disponível
em viewport compacta; a matriz mantém sua rolagem horizontal independente e
reserva espaço para o último cartão não ficar coberto. Em viewport estreita, os
grupos refluem em duas colunas e depois em uma coluna conforme o espaço
disponível, sem cortar texto ou foco.

Os cartões recebem recuo interno vertical e horizontal para manter as bordas
das células de hora visíveis. Horários intermediários, como `07:10`, continuam
posicionados pelo minuto real retornado pela API; o recuo é somente visual e
não arredonda nem altera o agendamento.

## Regras do domínio

- Cada agendamento pertence a um paciente, uma unidade e um serviço.
- Profissional é opcional na criação.
- Duração e preço ficam registrados como valores históricos.
- Usuário `BASIC` usa os padrões do serviço; `ADMIN` pode sobrescrevê-los.
- Conflitos de paciente/profissional e capacidade são validados pelo backend e
  apresentados pelo formulário.
- Data e horário são normalizados conforme o fuso IANA da unidade.

### Atendimentos em grupo

Cada registro representa um único paciente. Portanto, para formar uma turma, a
interface envia uma criação independente para cada paciente, inclusive quando o
intervalo já contém outro agendamento. A API é a única autoridade para aceitar
uma vaga, bloquear sobreposição do próprio paciente ou profissional e recusar
capacidade esgotada. Quando aceitos, os registros simultâneos aparecem lado a
lado na grade semanal, com cartão e estado próprios por paciente.

Recorrência, remarcação e os recursos exibidos como `Em breve` fazem parte de
incrementos posteriores e não são alterados por este módulo.
