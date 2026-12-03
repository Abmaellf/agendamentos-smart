# Implementação das cores da agenda no front-end

## Objetivo

Este documento descreve, passo a passo, onde alterar as cores da agenda semanal no front-end:

- destaque da coluna do dia selecionado;
- hover da célula de dia e hora;
- hover da linha inteira da hora;
- borda e separadores da grade;
- cores dos cards por status;
- cores da legenda;
- efeitos de hover dos cards;
- cores do status no modal de detalhes;
- testes que precisam ser conferidos após a alteração.

Este guia documenta a implementação e não altera o código da aplicação por si só.

## 1. Arquitetura visual da agenda

A agenda que aparece na tela da imagem é renderizada por:

~~~
src/features/appointments/pages/appointments-page.tsx
~~~

O módulo de agenda confirma esse fluxo em:

~~~
src/features/appointments/README.md:40
~~~

O componente AppointmentsPage é a fonte atual da grade, dos cabeçalhos dos dias, da régua horária, dos cards, da legenda e dos estados de hover.

Os tokens globais de cor ficam em:

~~~
src/globals.css:49
src/globals.css:111
~~~

Esse arquivo é carregado pela aplicação em:

~~~
src/App.tsx:10
~~~

O README de estilos confirma que src/globals.css é a fonte única dos tokens globais:

~~~
src/styles/README.md:20
src/styles/README.md:24
~~~

### 1.1. Atenção ao componente legado

Não comece a alteração por:

~~~
src/components/Card/CardPatient/cardPatient.tsx
~~~

Esse componente possui um mapa antigo de status em:

~~~
src/components/Card/CardPatient/cardPatient.tsx:7
~~~

Porém, o README de componentes informa que Card e CardPatient são componentes legados sem consumidor atual. A tela da imagem usa o card renderizado diretamente dentro de AppointmentsPage.

## 2. Antes de editar o código

O repositório usa OpenSpec. Antes de alterar código, testes ou comportamento visual, deve existir uma change em:

~~~
openspec/changes/<change-id>/
~~~

Essa change deve conter:

~~~
proposal.md
specs/<capability>/spec.md
tasks.md
~~~

A change ativa de refatoração mobile informa que alterar a paleta ou a semântica dos cartões está fora do escopo:

~~~
openspec/changes/refatorar-agenda-mobile/proposal.md:90
~~~

Portanto, para efetivar uma nova paleta, crie uma nova change específica, por exemplo:

~~~bash
openspec new change alterar-paleta-visual-agenda
~~~

Depois, documente na proposta:

- quais cores serão alteradas;
- se a mudança vale para todos os status ou apenas para AGENDADO;
- se a legenda deve acompanhar a mudança;
- se o modal de detalhes também deve usar a mesma paleta;
- quais contrastes serão preservados;
- quais testes serão atualizados.

## 3. Alterar a cor da coluna do dia selecionado

### 3.1. Identificar o comportamento atual

O destaque verde da coluna, como o destaque da quarta-feira mostrado na imagem, não é um hover de mouse. Ele é controlado por:

~~~
src/features/appointments/pages/appointments-page.tsx:555
~~~

O código calcula:

~~~tsx
const isSelected = day.key === selectedDayKey
~~~

Isso significa que a cor é aplicada ao dia correspondente à data selecionada na agenda.

### 3.2. Alterar o fundo do cabeçalho da coluna

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:567
~~~

Código atual:

~~~tsx
'bg-[#e9f8f2] shadow-[inset_0_3px_0_#069b6d]'
~~~

Esse trecho controla:

- o fundo do cabeçalho do dia selecionado: #e9f8f2;
- a linha superior interna do cabeçalho: #069b6d.

Exemplo:

~~~tsx
'bg-[#eef2ff] shadow-[inset_0_3px_0_#6366f1]'
~~~

### 3.3. Alterar o fundo do corpo da coluna

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:749
~~~

Código atual:

~~~tsx
isSelected && 'bg-[#f4fcf8]/70'
~~~

Exemplo:

~~~tsx
isSelected && 'bg-[#eef2ff]/70'
~~~

O sufixo /70 mantém a transparência aproximada de 70%. Remova ou ajuste essa transparência somente se essa for uma decisão visual intencional.

### 3.4. Alterar o texto do dia selecionado

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:575
~~~

Código atual:

~~~tsx
isSelected && 'text-[#075e46]'
~~~

Exemplo:

~~~tsx
isSelected && 'text-[#3730a3]'
~~~

### 3.5. Alterar o ícone de calendário da coluna selecionada

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:593
~~~

Código atual:

~~~tsx
isSelected && 'text-[#057c59]'
~~~

Exemplo:

~~~tsx
isSelected && 'text-[#4f46e5]'
~~~

### 3.6. Alterar o selo “Hoje”

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:584
~~~

Código atual:

~~~tsx
bg-[#069b6d]
~~~

Exemplo:

~~~tsx
bg-[#4f46e5]
~~~

## 4. Alterar o hover da célula de dia e hora

O hover específico de uma combinação de dia e hora, como quarta-feira às 11:00, usa o estado:

~~~
src/features/appointments/pages/appointments-page.tsx:171
~~~

Código atual:

~~~tsx
const [hoveredDayHour, setHoveredDayHour] = useState<string | null>(null)
~~~

A chave da célula é criada em:

~~~
src/features/appointments/pages/appointments-page.tsx:757
~~~

~~~tsx
const cellKey = `\${day.key}-\${hour}`
~~~

### 4.1. Alterar o fundo da célula em hover

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:777
~~~

Código atual:

~~~tsx
hoveredHour === hour && 'bg-[#dff7eb]/70'
~~~

Exemplo:

~~~tsx
hoveredHour === hour && 'bg-[#e0e7ff]/70'
~~~

Esse fundo aparece na célula correspondente à hora enquanto a linha da mesma hora permanece destacada nas demais colunas.

### 4.2. Alterar a borda da célula sob o cursor

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:779
~~~

Código atual:

~~~tsx
hoveredDayHour === cellKey && 'border-[#6F3CFF]'
~~~

Exemplo:

~~~tsx
hoveredDayHour === cellKey && 'border-[#4f46e5]'
~~~

O código mantém uma borda transparente no estado normal:

~~~tsx
'pointer-events-auto absolute inset-x-0 z-0 border border-transparent transition-colors'
~~~

Essa borda transparente reserva o espaço de 1 px e evita deslocamento da grade quando o hover aparece.

### 4.3. Eventos que controlam a célula

Os eventos estão em:

~~~
src/features/appointments/pages/appointments-page.tsx:767
src/features/appointments/pages/appointments-page.tsx:771
~~~

Ao entrar na célula:

~~~tsx
setHoveredHour(hour)
setHoveredDayHour(cellKey)
~~~

Ao sair:

~~~tsx
setHoveredHour(null)
setHoveredDayHour(null)
~~~

Não altere esses eventos apenas para trocar a cor. Eles controlam o comportamento, enquanto as classes Tailwind controlam a aparência.

### 4.4. Importante: não existe hover da coluna inteira

O código atual possui:

- destaque da coluna selecionada por isSelected;
- hover da combinação dia + hora por hoveredDayHour;
- hover da linha inteira da hora por hoveredHour.

Não existe, atualmente, um estado que destaque uma coluna inteira somente quando o mouse passa sobre qualquer parte dela. Para implementar esse comportamento seria necessário criar um novo estado de coluna e novos handlers. Apenas trocar bg-[#dff7eb]/70 não transforma o hover de célula em hover de coluna inteira.

## 5. Alterar o hover da linha inteira da hora

O estado da linha horária está em:

~~~
src/features/appointments/pages/appointments-page.tsx:170
~~~

~~~tsx
const [hoveredHour, setHoveredHour] = useState<number | null>(null)
~~~

A relação definida pelo código é:

~~~
hoveredHour    -> todas as colunas da mesma hora -> fundo verde
hoveredDayHour -> uma célula específica         -> borda roxa
~~~

### 5.1. Alterar o fundo da linha na régua lateral

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:646
~~~

Código atual:

~~~tsx
hoveredHour === row.hour && 'bg-[#dff7eb]'
~~~

Exemplo:

~~~tsx
hoveredHour === row.hour && 'bg-[#e0e7ff]'
~~~

### 5.2. Alterar o fundo do texto da hora

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:654
~~~

Código atual:

~~~tsx
'rounded-sm bg-[#dff7eb] text-[#075e46]'
~~~

Exemplo:

~~~tsx
'rounded-sm bg-[#e0e7ff] text-[#3730a3]'
~~~

Ao trocar o fundo, revise o texto para manter contraste suficiente.

### 5.3. Alterar o fundo da linha dentro das colunas

Edite:

~~~
src/features/appointments/pages/appointments-page.tsx:777
~~~

Código atual:

~~~tsx
hoveredHour === hour && 'bg-[#dff7eb]/70'
~~~

Exemplo:

~~~tsx
hoveredHour === hour && 'bg-[#e0e7ff]/70'
~~~

Para manter o mesmo efeito visual em toda a linha, altere as ocorrências das linhas 646, 654 e 777 de forma coordenada.

### 5.4. Eventos da régua horária

Os eventos da régua estão em:

~~~
src/features/appointments/pages/appointments-page.tsx:628
src/features/appointments/pages/appointments-page.tsx:632
src/features/appointments/pages/appointments-page.tsx:636
src/features/appointments/pages/appointments-page.tsx:640
~~~

Eles atendem mouse e teclado:

- onMouseEnter ativa a hora;
- onMouseLeave limpa a hora;
- onFocus ativa a hora por teclado;
- onBlur limpa a hora por teclado.

Por isso, essa cor também aparece quando a régua recebe foco acessível.

### 5.5. Alterar as linhas normais da grade

Se a intenção for alterar a linha divisória normal, sem hover, edite:

~~~
src/features/appointments/pages/appointments-page.tsx:645
src/features/appointments/pages/appointments-page.tsx:692
~~~

O estilo atual usa:

~~~tsx
border-[#dfe9ef]
~~~

Não confunda essa linha normal com o fundo verde do hover ou com a borda roxa da célula sob o cursor.

## 6. Alterar as cores dos cards por status

O mapa dos cards está em:

~~~
src/features/appointments/pages/appointments-page.tsx:52
~~~

Código atual:

~~~tsx
const appointmentStatusClassNames = {
  AGENDADO: 'bg-appointment-yellow text-black',
  FALTA: 'bg-appointment-red text-white',
  REAGENDADO: 'bg-appointment-yellow text-black',
  CANCELADO: 'bg-appointment-graphite text-white',
  ATENDENDO: 'bg-appointment-blue text-white',
  FINALIZADO: 'bg-appointment-green text-white',
} satisfies Record<AppointmentStatus, string>
~~~

As classes são aplicadas ao card em:

~~~
src/features/appointments/pages/appointments-page.tsx:966
~~~

### 6.1. Alterar globalmente o amarelo de AGENDADO e REAGENDADO

Atualmente os dois status usam bg-appointment-yellow:

~~~
src/features/appointments/pages/appointments-page.tsx:53
src/features/appointments/pages/appointments-page.tsx:55
~~~

O valor real do amarelo está em:

~~~
src/globals.css:111
~~~

Código atual:

~~~css
--appointment-yellow: #ffcf2e;
~~~

Exemplo de troca para roxo:

~~~css
--appointment-yellow: #8b5cf6;
~~~

Essa é a opção recomendada quando AGENDADO e REAGENDADO devem continuar pertencendo ao mesmo grupo visual. A troca atualiza:

- os cards de AGENDADO;
- os cards de REAGENDADO;
- a legenda que usa bg-appointment-yellow;
- qualquer componente ainda ativo que use o token amarelo.

O token é exposto ao Tailwind em:

~~~
src/globals.css:49
~~~

~~~css
--color-appointment-yellow: var(--appointment-yellow);
~~~

### 6.2. Alterar apenas AGENDADO

Se somente AGENDADO deve mudar e REAGENDADO deve continuar amarelo, edite diretamente:

~~~
src/features/appointments/pages/appointments-page.tsx:53
~~~

Exemplo:

~~~tsx
AGENDADO: 'bg-[#8b5cf6] text-white',
~~~

Nesse caso:

- AGENDADO ficará roxo;
- REAGENDADO continuará usando bg-appointment-yellow;
- a legenda continuará agrupando ambos no item amarelo, a menos que também seja alterada.

Como a especificação atual agrupa AGENDADO e REAGENDADO na mesma categoria visual, mudar somente um dos dois exige atualizar também a legenda e a documentação da capability.

### 6.3. Alterar o status FALTA

O card usa:

~~~
src/features/appointments/pages/appointments-page.tsx:54
~~~

~~~tsx
FALTA: 'bg-appointment-red text-white'
~~~

O token da cor vermelha está em:

~~~
src/globals.css:115
~~~

~~~css
--appointment-red: #f51f3d;
~~~

### 6.4. Alterar o status CANCELADO

O card usa:

~~~
src/features/appointments/pages/appointments-page.tsx:56
~~~

~~~tsx
CANCELADO: 'bg-appointment-graphite text-white'
~~~

O token grafite está em:

~~~
src/globals.css:114
~~~

~~~css
--appointment-graphite: #2f3032;
~~~

### 6.5. Alterar o status ATENDENDO

O card usa:

~~~
src/features/appointments/pages/appointments-page.tsx:57
~~~

~~~tsx
ATENDENDO: 'bg-appointment-blue text-white'
~~~

O token azul está em:

~~~
src/globals.css:113
~~~

~~~css
--appointment-blue: #2563eb;
~~~

### 6.6. Alterar o status FINALIZADO

O card usa:

~~~
src/features/appointments/pages/appointments-page.tsx:58
~~~

~~~tsx
FINALIZADO: 'bg-appointment-green text-white'
~~~

O token verde está em:

~~~
src/globals.css:112
~~~

~~~css
--appointment-green: #069b6d;
~~~

### 6.7. Ajustar a cor do texto do card

Cards claros usam text-black:

~~~
src/features/appointments/pages/appointments-page.tsx:53
src/features/appointments/pages/appointments-page.tsx:55
~~~

Cards escuros usam text-white:

~~~
src/features/appointments/pages/appointments-page.tsx:54
src/features/appointments/pages/appointments-page.tsx:56
src/features/appointments/pages/appointments-page.tsx:57
src/features/appointments/pages/appointments-page.tsx:58
~~~

Se a nova cor de fundo for escura, troque o texto para text-white. Se a nova cor for clara, use text-black ou um token de texto escuro. A cor não deve ser usada como único indicador do status: o card continua exibindo nome, serviço e descrição acessível do status.

## 7. Alterar a cor da legenda

A legenda é definida em:

~~~
src/features/appointments/pages/appointments-page.tsx:74
~~~

O item amarelo usa:

~~~
src/features/appointments/pages/appointments-page.tsx:78
~~~

~~~tsx
colorClassName: 'bg-appointment-yellow'
~~~

Como a legenda usa o mesmo token do card, alterar src/globals.css:111 mantém a legenda sincronizada automaticamente.

Se for usada uma cor direta somente no card, por exemplo bg-[#8b5cf6], a legenda não mudará sozinha. Nesse caso, altere também a linha 78 ou crie um token semântico novo.

A legenda desktop é renderizada em:

~~~
src/features/appointments/pages/appointments-page.tsx:1071
~~~

No mobile, a mesma lista é apresentada dentro do popover em:

~~~
src/features/appointments/pages/appointments-page.tsx:1010
~~~

## 8. Alterar o efeito de hover do card

O card recebe os efeitos de interação em:

~~~
src/features/appointments/pages/appointments-page.tsx:962
~~~

Código atual:

~~~tsx
'absolute z-[2] flex min-w-0 flex-col justify-center gap-0.5 overflow-hidden rounded-[0.35rem] border border-white/80 leading-tight shadow-[0_4px_10px_rgb(32_32_36_/_16%)] transition-[transform,box-shadow,filter] duration-[160ms] hover:z-[3] hover:-translate-y-0.5 hover:saturate-[1.04] hover:shadow-[0_8px_16px_rgb(32_32_36_/_22%)]'
~~~

Esse trecho altera:

- elevação do card: hover:z-[3];
- deslocamento vertical: hover:-translate-y-0.5;
- saturação: hover:saturate-[1.04];
- sombra: hover:shadow-[0_8px_16px_rgb(32_32_36_/_22%)].

O hover do card não troca explicitamente a cor de fundo. A cor de fundo continua sendo definida pelo status em appointmentStatusClassNames.

## 9. Alterar a cor do status no modal de detalhes

O modal possui um mapa de cores separado do card:

~~~
src/features/appointments/components/appointment-details-dialog.tsx:40
~~~

Para AGENDADO, o estilo atual está em:

~~~
src/features/appointments/components/appointment-details-dialog.tsx:46
~~~

~~~tsx
className: 'border-[#f6c343] bg-[#fff1b8] text-[#4b3a00]',
~~~

Se o amarelo do card for alterado, esse modal não será alterado automaticamente. Para manter a mesma paleta, altere também essa linha.

O status REAGENDADO possui configuração própria em:

~~~
src/features/appointments/components/appointment-details-dialog.tsx:66
~~~

Código atual:

~~~tsx
className: 'border-[#c7ced7] bg-[#f4f6f8] text-[#53657a]',
~~~

Se REAGENDADO continuar compartilhando a cor de AGENDADO, essa apresentação do modal também precisará ser alinhada.

## 10. Testes relacionados

### 10.1. Testes do hover de célula

O teste do hover da célula está em:

~~~
src/features/appointments/__tests__/appointments-page.integration.test.tsx:569
~~~

Ele verifica:

- data-hovered="true" na célula sob o cursor;
- border-[#6F3CFF] na célula sob o cursor;
- bg-[#dff7eb]/70 na célula sob o cursor;
- bg-[#dff7eb]/70 nas outras células da mesma hora;
- ausência da cor após mouseLeave.

Se a cor do hover for alterada diretamente no JSX, atualize as expectativas desse teste.

### 10.2. Teste do hover sobre o card

O teste do hover provocado pelo card está em:

~~~
src/features/appointments/__tests__/appointments-page.integration.test.tsx:596
~~~

Ele confirma que passar o mouse no card também destaca a célula correspondente.

### 10.3. Testes dos status dos cards

As expectativas dos tokens de status estão em:

~~~
src/features/appointments/__tests__/appointments-page.integration.test.tsx:732
~~~

O teste atual espera:

~~~tsx
['AGENDADO', 'bg-appointment-yellow', 'text-black'],
['FALTA', 'bg-appointment-red', 'text-white'],
['REAGENDADO', 'bg-appointment-yellow', 'text-black'],
['CANCELADO', 'bg-appointment-graphite', 'text-white'],
['ATENDENDO', 'bg-appointment-blue', 'text-white'],
['FINALIZADO', 'bg-appointment-green', 'text-white'],
~~~

Se somente o valor hexadecimal do token for alterado em src/globals.css:111, as classes continuarão iguais e essas expectativas normalmente não precisam mudar.

Se o mapa for alterado para uma classe diferente, como bg-[#8b5cf6], atualize também a expectativa correspondente.

### 10.4. Teste do botão roxo da hora corrente

Se a alteração envolver a cor roxa #6F3CFF da célula ou do botão +, confira também:

~~~
src/features/appointments/__tests__/current-hour-action.integration.test.tsx:136
~~~

## 11. Verificação local

Depois de implementar a alteração, execute:

~~~bash
npm run lint
npm run build
npm run test -- src/features/appointments/__tests__/appointments-page.integration.test.tsx --reporter=dot
~~~

Se o botão da hora corrente ou a cor roxa também tiverem sido alterados, execute adicionalmente:

~~~bash
npm run test -- src/features/appointments/__tests__/current-hour-action.integration.test.tsx --reporter=dot
~~~

Antes de concluir a change, valide o OpenSpec:

~~~bash
openspec validate <change-id> --strict
~~~

## 12. Checklist de implementação

- [ ] Confirmar que a alteração será feita em AppointmentsPage, não no card legado.
- [ ] Decidir se a mudança é para coluna selecionada ou para hover real.
- [ ] Alterar o cabeçalho da coluna selecionada em appointments-page.tsx:567, se necessário.
- [ ] Alterar o corpo da coluna selecionada em appointments-page.tsx:749, se necessário.
- [ ] Alterar o hover da célula em appointments-page.tsx:777 e appointments-page.tsx:779, se necessário.
- [ ] Alterar o hover da linha na régua em appointments-page.tsx:646 e appointments-page.tsx:654.
- [ ] Alterar o hover da linha dentro da matriz em appointments-page.tsx:777.
- [ ] Alterar a cor dos cards no token global globals.css:111 quando AGENDADO e REAGENDADO devem compartilhar a cor.
- [ ] Alterar appointmentStatusClassNames nas linhas 53 a 58 quando somente um status deve mudar.
- [ ] Conferir a legenda em appointments-page.tsx:78.
- [ ] Conferir o modal em appointment-details-dialog.tsx:46 e appointment-details-dialog.tsx:66.
- [ ] Atualizar testes caso os nomes das classes Tailwind mudem.
- [ ] Verificar contraste do texto dos cards.
- [ ] Rodar lint, build e testes da agenda.
- [ ] Rodar openspec validate <change-id> --strict.

## 13. Resumo rápido

Para trocar somente o amarelo dos cards agendados mantendo a mesma semântica visual para AGENDADO, REAGENDADO e legenda, o ponto principal é:

~~~
src/globals.css:111
~~~

Troque:

~~~css
--appointment-yellow: #ffcf2e;
~~~

Por uma nova cor, por exemplo:

~~~css
--appointment-yellow: #8b5cf6;
~~~

Para trocar o hover verde da linha da hora, os pontos principais são:

~~~
src/features/appointments/pages/appointments-page.tsx:646
src/features/appointments/pages/appointments-page.tsx:654
src/features/appointments/pages/appointments-page.tsx:777
~~~

Para trocar a borda roxa da célula de dia e hora:

~~~
src/features/appointments/pages/appointments-page.tsx:779
~~~

Para trocar o fundo da coluna do dia selecionado:

~~~
src/features/appointments/pages/appointments-page.tsx:567
src/features/appointments/pages/appointments-page.tsx:749
~~~
