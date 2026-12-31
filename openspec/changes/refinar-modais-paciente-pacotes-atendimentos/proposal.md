# Proposal

## Why

O detalhe atual do paciente e o histórico de pacotes apresentam as informações em um modal compacto, com pouca hierarquia visual. As imagens fornecidas mostram uma leitura mais clara dos dados do paciente, de cada contratação e do status de seus atendimentos; esta change especifica esse refinamento visual sobre o fluxo já existente.

## What Changes

- Ampliar e reorganizar o modal de detalhe do paciente com cabeçalho verde em destaque, nome e identificação visual, dados cadastrais em grupos legíveis, seção de pacotes e ações finais hierarquizadas.
- Apresentar cada contratação em um card destacado, com descrição histórica, data, unidade, quantidade contratada e ação “Ver atendimentos” facilmente identificável. A apresentação compartilhada alcança o detalhe e a edição do paciente.
- Refinar o modal “Atendimentos do pacote” com cabeçalho, identificação e quantidade da contratação, além de uma linha por atendimento com sequência, data, horário e status textual acompanhado de indicador visual próprio.
- Adaptar os dois modais e os cards a telas estreitas, conteúdo longo e listas extensas, mantendo navegação por teclado, foco e estados remotos compreensíveis.
- As datas, nomes e quantidades das imagens são exemplos visuais; a interface continua exibindo exclusivamente os dados autorizados retornados pela API.
- Fora de escopo: mudar a grade de pacientes, o formulário de edição, as regras ou o ciclo de vida dos atendimentos, a paginação e ordenação do histórico, ou criar ações de mutação nos pacotes.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `legacy-patient-management`: define a apresentação observável do detalhe do paciente, dos cards de contratações e do modal de atendimentos vinculados.

## Impact

- Frontend: componentes da feature `patients` responsáveis pelo detalhe, pelo histórico compartilhado e pelo modal de atendimentos, com testes de interface, atualização do README da feature e guia técnico da implementação em `docs/`.
- Contratos HTTP, rotas, dados e permissões: sem alterações previstas. Permanecem `/paciente`, as consultas de contratações existentes, a leitura somente do histórico e as ações administrativas já autorizadas; a API segue como fonte dos dados e da autorização.
- Dependências e backend: nenhuma alteração prevista.
