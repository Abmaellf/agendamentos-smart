# Design

## Context

Ver [proposal.md](./proposal.md) para a motivação e [spec.md](./specs/legacy-patient-management/spec.md) para os cenários. Em `/paciente`, `PatientDetailModal` apresenta dados e ações, `PatientPackageHistory` é compartilhado entre detalhe e edição, e `PackageContractAppointmentsModal` abre sobre o modal anterior. A página já mantém paciente, página do histórico e contratação selecionada; as consultas atuais fornecem os dados necessários. O diálogo base é compartilhado por outras features, e a agenda já usa rótulos e cores para os estados dos atendimentos.

## Goals / Non-Goals

**Goals:**

- Traduzir a composição das imagens em uma hierarquia consistente no desktop e em telas estreitas, sem fixar valores da amostra.
- Manter o componente compartilhado de histórico como único lugar para a apresentação dos cards no detalhe e na edição.
- Preservar os fluxos de dados, foco e autorização existentes enquanto os modais ganham uma apresentação mais ampla.

**Non-Goals:**

- Trocar o componente global de diálogo ou reformular outros modais da aplicação.
- Centralizar toda a paleta de status da agenda, refatorar os adaptadores da API ou introduzir novos campos de domínio.

## Decisions

### Aplicar o layout na feature de pacientes

Usar estilos locais nos três componentes visuais da feature. No detalhe, o container ganha largura maior, cabeçalho verde com ícone e nome, corpo de informações em duas colunas quando houver espaço, divisão antes dos pacotes e rodapé de ações com hierarquia clara. Em telas estreitas, informações e ações se empilham. O conteúdo fica limitado à altura da viewport e rola internamente; controles de fechar continuam alcançáveis. O diálogo base conserva seu comportamento de foco e Escape.

Alternativa considerada: alterar `DialogContent` globalmente. Isso afetaria modais sem relação com a mudança e ampliaria a verificação necessária.

### Manter um card por contratação na apresentação compartilhada

`PatientPackageHistory` recebe o visual de card claro com borda suave, ícone de pacote e botão de contorno, mantendo o texto vindo do snapshot e os metadados da API. Descrições longas quebram linha; o botão passa para uma linha própria quando faltar largura. A paginação existente continua fora dos cards e usa os metadados remotos. O modal de edição conserva o formulário e recebe apenas a apresentação compartilhada do histórico, com ajustes de largura se necessários para a responsividade.

Alternativa considerada: compor cards diferentes para detalhe e edição. Isso duplicaria regras visuais e facilitaria divergências entre os contextos.

### Representar status sem depender da cor

No modal de atendimentos, cada item ganha linha com faixa lateral e badge correspondente ao status retornado. Usar a semântica já adotada na agenda: grafite para `CANCELADO`, âmbar para `AGENDADO`, azul para `ATENDENDO`, verde para `FINALIZADO`, vermelho ou laranja para `FALTA`, e tratamento neutro distinto para `REAGENDADO`. O texto do status permanece visível junto da data e horário; a cor só reforça a leitura. A quantidade contratada permanece um dado do contrato, sem inferir a quantidade de linhas ou o status pela data.

Alternativa considerada: copiar apenas as cinco cores da imagem. Isso omitiria `REAGENDADO`, que já é reconhecido pelo contrato da interface, e criaria um status sem apresentação definida.

### Preservar a navegação dos diálogos empilhados

O botão de cada card continua passando a contratação selecionada para a página. O modal superior consulta o detalhamento somente ao abrir; ao fechar, restaura o foco ao botão acionador e deixa intactos a página do histórico e o rascunho de edição. A ação de fechar do modal de atendimentos recebe nome acessível em português. Carregamento, falha, nova tentativa e vazio ocupam o corpo do mesmo layout, com identificação da contratação visível.

Alternativa considerada: desmontar o modal do paciente para abrir os atendimentos. Isso perderia o contexto e o foco de retorno já entregues.

## Risks / Trade-offs

- [Cabeçalhos maiores e descrições longas podem ultrapassar a viewport] → limitar a altura, permitir rolagem vertical interna e verificar larguras de desktop e celular com conteúdo extenso.
- [Modais empilhados podem criar foco em um controle atrás do modal superior] → manter somente o superior interativo e verificar Tab, Escape, fechamento visível e retorno ao acionador nos contextos de detalhe e edição.
- [Cores de status podem divergir da agenda ao longo do tempo] → comparar os seis estados com a apresentação existente durante a implementação e manter rótulo textual como informação principal.
- [Exemplos da imagem têm quantidades diferentes entre as duas telas] → vincular os números aos campos de cada resposta da API e testar um caso em que quantidade contratada e lista retornada diferem.

## Migration Plan

Não há migration de dados nem alteração de contrato ou implantação coordenada. Entregar o visual da feature, executar testes de interface e inspeção visual responsiva, atualizar o README de `patients` e validar a change. A reversão consiste em restaurar a apresentação anterior dos componentes, sem modificar os dados persistidos.
