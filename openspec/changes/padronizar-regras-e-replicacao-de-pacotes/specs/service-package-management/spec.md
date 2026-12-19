# Spec Delta

## MODIFIED Requirements

### Requirement: Pacote define serviço, sessões, dias e preço configuráveis

Cada pacote MUST possuir identificador gerado, unidade autorizada, um serviço da
clínica, descrição automática, total inteiro positivo de sessões, preço decimal
não negativo, situação ativa/inativa, permissão de edição dos dias no agendamento
e um conjunto único de um a cinco dias entre segunda e sexta. Profissional,
horário e disponibilidade não fazem parte da definição nesta capability.

#### Scenario: Cadastro com combinação livre de dias

- **WHEN** um administrador cadastrar um pacote de dez sessões com segunda e quarta-feira e preço total de R$ 400,00
- **THEN** o pacote MUST conservar serviço, unidade, sessões, dias e preço informados, apresentar a descrição gerada e persistir a permissão de edição escolhida

#### Scenario: Fim de semana configurado

- **WHEN** um administrador tentar selecionar ou enviar sábado ou domingo, isoladamente ou junto de dias úteis
- **THEN** a interface MUST impedir a seleção e a API MUST rejeitar a definição sem persistir o pacote

### Requirement: Entradas inválidas são rejeitadas sem criar ou alterar pacote

O sistema MUST rejeitar serviço inválido ou não autorizado, unidade não
autorizada ou sem código, sessões não inteiras ou menores que a frequência,
preço negativo, dias vazios, repetidos, inválidos ou de fim de semana e política
de edição inválida. A API MUST validar os dados e produzir erros identificáveis;
a descrição MUST ser derivada dos dados autorizados, sem exigir nome livre.

#### Scenario: Tentativa sem dias configurados

- **WHEN** um administrador enviar um pacote sem nenhum dia da semana
- **THEN** o sistema MUST rejeitar a solicitação e informar que ao menos um dia é obrigatório

#### Scenario: Tentativa com quantidade de sessões inválida

- **WHEN** um administrador enviar total de sessões zero, negativo ou fracionário
- **THEN** o sistema MUST rejeitar a solicitação sem persistir alteração parcial

#### Scenario: Sessões inferiores à frequência

- **WHEN** um administrador informar duas sessões e selecionar os cinco dias úteis
- **THEN** o formulário MUST impedir o salvamento e informar `Total de sessões não pode ser menor que a frequência semanal.`, e a API MUST rejeitar a mesma combinação se enviada diretamente

#### Scenario: Sessões iguais à frequência

- **WHEN** um administrador informar cinco sessões e cinco dias úteis, com os demais campos válidos
- **THEN** o sistema MUST aceitar a definição com frequência de cinco por semana

#### Scenario: Sessões superiores à frequência sem múltiplo exato

- **WHEN** um administrador informar três sessões e selecionar segunda e sexta, com os demais campos válidos
- **THEN** o sistema MUST aceitar a definição sem exigir que o total de sessões seja múltiplo da frequência

#### Scenario: Alteração de sessões ou dias invalida o formulário

- **WHEN** o total de sessões for reduzido ou um dia for acrescentado e o total ficar menor que a frequência
- **THEN** o formulário MUST atualizar a frequência, associar o erro ao total de sessões e impedir salvar até a correção, preservando os demais valores

### Requirement: Administradores consultam pacotes por critérios administrativos

O sistema MUST permitir listar e detalhar pacotes do escopo autorizado, com
filtros por unidade, serviço, situação, total de sessões e descrição
identificadora. Cada resultado MUST comunicar descrição, serviço, unidade,
sessões, dias, frequência derivada, preço total, situação e permissão de edição
dos dias. Registros legados MUST continuar localizáveis pelo nome histórico.

#### Scenario: Filtro por serviço e situação

- **WHEN** um administrador consultar pacotes ativos de um serviço na unidade autorizada
- **THEN** o sistema MUST retornar somente os pacotes que atendam simultaneamente aos filtros e ao escopo

#### Scenario: Consulta de pacote inativo no histórico administrativo

- **WHEN** um administrador solicitar os detalhes de um pacote inativo de sua unidade
- **THEN** o sistema MUST apresentar a definição histórica e sua situação inativa

### Requirement: Pacotes sem agendamento vinculado podem ser atualizados

Um administrador MUST poder alterar serviço, total de sessões, preço total,
dias, permissão de edição dos dias e situação de um pacote sem agendamentos
vinculados. A atualização MUST validar as novas regras, recalcular descrição e
frequência, preservar a unidade de origem e os dados de auditoria. Nome e
descrição livres MUST deixar de ser campos de edição para a nova definição.

#### Scenario: Atualização antes do primeiro uso

- **WHEN** um administrador alterar preço e dias de um pacote sem agendamentos vinculados
- **THEN** o sistema MUST persistir os valores válidos e apresentar frequência e descrição correspondentes aos novos dias

#### Scenario: Edição da política antes do primeiro uso

- **WHEN** um administrador alterar a permissão de edição dos dias de um pacote sem uso
- **THEN** a nova política MUST ser persistida e retornada na próxima consulta do pacote

## ADDED Requirements

### Requirement: Cada unidade da clínica possui um código sequencial estável para pacotes

O sistema MUST atribuir a cada unidade um código numérico único dentro da
clínica, em sequência iniciada em `001`, com pelo menos três dígitos. Unidades
existentes MUST receber códigos por ordem estável de cadastro; novas unidades
MUST receber o próximo código livre da clínica, inclusive sob criação
concorrente. Após a atribuição, o código MUST permanecer estável e MUST não ser
reutilizado para renumerar outras unidades.

#### Scenario: Unidades existentes recebem códigos por clínica

- **WHEN** uma clínica possuir três unidades sem código ao aplicar a atualização de dados
- **THEN** as unidades MUST receber `001`, `002` e `003` segundo a ordem estável de cadastro, sem misturar a sequência com unidades de outra clínica

#### Scenario: Nova unidade da clínica

- **WHEN** uma clínica com códigos `001` e `002` cadastrar outra unidade
- **THEN** a nova unidade MUST receber `003`, sem modificar os códigos anteriores

#### Scenario: Mais de 999 unidades

- **WHEN** a sequência de uma clínica passar de `999`
- **THEN** o próximo código MUST ser `1000`, sem truncamento ou duplicação

### Requirement: A descrição do pacote é composta automaticamente

A descrição MUST seguir
`<SESSÕES>-<SERVIÇO>-<FREQUÊNCIA>-<DIAS ABREVIADOS>-<CODE DA UNIDADE>`, sem
ponto e vírgula final. O nome do serviço MUST usar maiúsculas, preservar acentos
e remover espaços externos; a frequência MUST ser a contagem dos dias distintos.
O código MUST vir do cadastro autorizado da unidade e preservar seus zeros à
esquerda. A API MUST ser a fonte da descrição persistida.

#### Scenario: Exemplo com dois dias

- **WHEN** o pacote tiver dez sessões, serviço Fisioterapia, segunda e sexta e código da unidade `001`
- **THEN** sua descrição MUST ser exatamente `10-FISIOTERAPIA-2-SEG E SEX-001`

#### Scenario: Exemplo com todos os dias úteis

- **WHEN** o pacote tiver dez sessões, serviço Fisioterapia, segunda a sexta e código da unidade `001`
- **THEN** sua descrição MUST ser exatamente `10-FISIOTERAPIA-5-SEG A SEX-001`

#### Scenario: Prévia da descrição acompanha o formulário

- **WHEN** sessões, serviço, dias ou unidade de um novo pacote forem alterados
- **THEN** o campo Descrição MUST refletir os componentes atuais automaticamente e permanecer somente leitura; sem componentes obrigatórios, MUST orientar o preenchimento sem apresentar uma descrição completa fictícia

#### Scenario: Unidade sem código disponível

- **WHEN** a unidade de origem ou de destino não possuir código disponível no catálogo autorizado
- **THEN** o sistema MUST informar a unidade afetada e impedir salvar o conjunto, sem usar identificador interno, nome ou código inventado como substituto

#### Scenario: Texto manipulado no envio

- **WHEN** uma solicitação contiver descrição ou nome diferente do resultado dos componentes autorizados
- **THEN** a API MUST produzir a descrição canônica e MUST não persistir o texto manipulado como identificação do novo pacote

### Requirement: Dias abreviados possuem ordem e representação determinísticas

Os dias MUST ser ordenados de segunda a sexta e abreviados como `SEG`, `TER`,
`QUA`, `QUI` e `SEX`. Um dia MUST usar apenas a sigla; dois, ` E `; três ou
quatro, vírgula e espaço entre as primeiras siglas e ` E ` antes da última.
Somente o conjunto completo de cinco dias MUST ser abreviado como `SEG A SEX`.

#### Scenario: Seleção fora de ordem

- **WHEN** sexta e segunda forem selecionadas nessa ordem
- **THEN** a representação MUST ser `SEG E SEX`, com frequência dois

#### Scenario: Um ou mais dias sem semana completa

- **WHEN** a seleção for somente terça, segunda e terça, segunda/quarta/sexta ou segunda/terça/quarta/quinta
- **THEN** as representações MUST ser respectivamente `TER`, `SEG E TER`, `SEG, QUA E SEX` e `SEG, TER, QUA E QUI`

### Requirement: O pacote registra a permissão de editar dias no agendamento

O formulário MUST oferecer o checkbox
`Permitir edição dos dias da semana no agendamento`. Marcado MUST significar
permissão concedida; desmarcado MUST significar dias fixos. Novos pacotes MUST
iniciar desmarcados. A opção MUST ser persistida, reapresentada na edição e
comunicada no detalhe; a imutabilidade de pacotes usados MUST também protegê-la.

#### Scenario: Criar com os dias fixos

- **WHEN** o administrador abrir um novo pacote e salvar sem marcar o checkbox
- **THEN** o pacote MUST ser salvo com a edição dos dias no agendamento desabilitada

#### Scenario: Criar com permissão e reabrir

- **WHEN** o administrador marcar o checkbox, salvar e reabrir um pacote ainda mutável
- **THEN** o checkbox MUST permanecer marcado e o detalhe MUST comunicar `Edição dos dias no agendamento: permitida`

#### Scenario: Pacote já usado

- **WHEN** um administrador tentar alterar a política de um pacote com agendamento vinculado
- **THEN** a API MUST rejeitar a alteração pela regra de imutabilidade, sem modificar contratos existentes

### Requirement: A replicação seleciona outras unidades autorizadas

Na criação de pacotes, o sistema MUST oferecer
`Replicar para outras unidades`, inicialmente desmarcado, e checkboxes com nome
e código dos destinos autorizados. A unidade de origem MUST ser excluída dos
destinos. Ativar a opção MUST exigir ao menos um destino; desativá-la MUST
limpar a seleção e salvar somente a origem.

#### Scenario: Criação sem replicação

- **WHEN** o administrador salvar um novo pacote sem ativar a opção
- **THEN** o sistema MUST criar somente o pacote da unidade de origem

#### Scenario: Replicar para destinos selecionados

- **WHEN** o administrador configurar a origem `001` e selecionar os destinos `002` e `003`
- **THEN** o sistema MUST criar uma definição na origem e uma em cada destino, sem criar pacote em unidades não marcadas

#### Scenario: Opção ativada sem destino

- **WHEN** o administrador ativar a replicação sem marcar outra unidade
- **THEN** o formulário MUST impedir salvar e informar `Selecione ao menos uma unidade para replicar.`

#### Scenario: Não há outra unidade autorizada

- **WHEN** o catálogo contiver somente a origem ou estiver indisponível
- **THEN** a replicação MUST ficar indisponível com motivo identificável; carregar ou falhar MUST não ser apresentado como seleção vazia bem-sucedida

#### Scenario: Origem alterada no cadastro

- **WHEN** a unidade de origem de um novo pacote for trocada após a seleção de destinos
- **THEN** a nova origem MUST ser removida dos destinos e a seleção MUST ser revalidada antes de salvar

### Requirement: As cópias de pacote são independentes e usam o código do destino

Cada cópia MUST possuir identificador, unidade e auditoria próprios, conservar
serviço, sessões, preço, dias, situação e política de edição da definição salva
e regenerar a descrição com o código do destino. Replicar MUST criar novas
definições, sem sobrescrever pacotes existentes, copiar vínculos de pacientes ou
agendamentos nem sincronizar alterações futuras entre as unidades.

#### Scenario: Descrições por destino

- **WHEN** `10-FISIOTERAPIA-2-SEG E SEX-001` for replicado para a unidade de código `002`
- **THEN** a cópia MUST se chamar `10-FISIOTERAPIA-2-SEG E SEX-002`, ter outro identificador e conservar as demais condições da definição

#### Scenario: Edição posterior da origem

- **WHEN** a definição da origem for alterada depois de uma replicação concluída
- **THEN** as cópias existentes MUST permanecer inalteradas

### Requirement: A gravação com replicação é atômica e protegida contra reenvio

A API MUST validar origem, destinos distintos, autorização administrativa,
clínica, código das unidades e serviço pertencente à clínica antes de gravar.
A operação MUST salvar todo o conjunto ou nenhum registro. Reenviar a mesma
operação com a mesma identidade de requisição MUST retornar o resultado anterior
sem novas cópias; erros MUST preservar o formulário e não comunicar sucesso.

#### Scenario: Destino inválido ou não autorizado

- **WHEN** um destino estiver fora do escopo, repetido, for a própria origem ou não tiver código, ou o serviço não pertencer à clínica
- **THEN** a API MUST rejeitar o conjunto sem criar a origem ou cópias, sem expor dados de outra clínica

#### Scenario: Falha ao persistir uma cópia

- **WHEN** ocorrer uma falha após o início da gravação do conjunto
- **THEN** nenhum registro da operação MUST permanecer gravado e a interface MUST permitir corrigir ou tentar novamente com os valores preservados

#### Scenario: Resposta perdida e nova tentativa

- **WHEN** o servidor concluir a gravação mas o cliente repetir o mesmo envio após perder a resposta
- **THEN** o servidor MUST retornar os mesmos identificadores de pacote, sem duplicar a origem ou as cópias

#### Scenario: Reuso da identidade com dados diferentes

- **WHEN** uma identidade de requisição já processada for reenviada com outros dados
- **THEN** a API MUST rejeitar o reuso sem modificar o resultado anterior

### Requirement: O histórico é preservado ao introduzir as novas regras de pacote

Pacotes antigos MUST continuar consultáveis sem reescrever nomes, descrições,
contratos ou sessões já gravados. Pacotes com fim de semana ou sessões menores
que a frequência MUST ser inelegíveis para novas contratações. Sem uso, MUST
ser possível corrigi-los pelas novas regras; com uso, a imutabilidade MUST exigir
uma nova definição. Ausência histórica de política MUST equivaler a permitir
edição, explicitada pela API.

#### Scenario: Pacote antigo inválido sem uso

- **WHEN** um administrador abrir para edição um pacote antigo com domingo ou sessões abaixo da frequência e sem agendamentos
- **THEN** o sistema MUST apontar a incompatibilidade, oferecer remoção explícita do dia proibido e exigir correção antes de salvar, sem remover dias silenciosamente

#### Scenario: Pacote antigo inválido já utilizado

- **WHEN** um pacote já usado contiver dias de fim de semana ou sessões abaixo da frequência
- **THEN** o histórico MUST permanecer acessível, novos agendamentos por esse pacote MUST ser recusados e a interface MUST orientar a criação de uma nova definição válida

#### Scenario: Pacote antigo válido sem política explícita

- **WHEN** um pacote anterior à mudança tiver dias úteis e sessões suficientes, mas não tiver valor gravado para a política
- **THEN** a API MUST comunicar a edição como permitida, mantendo a elegibilidade histórica sem tratar novos pacotes como permitidos por padrão
