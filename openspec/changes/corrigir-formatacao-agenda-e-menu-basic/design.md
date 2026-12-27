# Design

## Context

Conforme `proposal.md`, o frontend já possui datas técnicas em `yyyy-MM-dd`,
um estado de data selecionada compartilhado pela casca, um cálculo separado de
`todayKey` na agenda e filtragem inicial de itens do menu pelo perfil. A
correção deve atuar somente na apresentação e conviver com changes ativas que
já tratam a grade, a hora corrente e a experiência de pacotes.

## Goals / Non-Goals

**Goals:**

- Manter ISO nos valores de entrada, saída e contratos, convertendo para pt-BR
  somente no texto visível da prévia.
- Separar semanticamente os estados `isToday` e `isSelected`, com uma única
  fonte visual para a indicação do dia atual.
- Garantir que o fundo de seleção não cubra os divisores horizontais da matriz.
- Esconder os cinco grupos pedidos somente após confirmação de `BASIC`, tanto
  na sidebar desktop quanto no painel compacto.
- Cobrir regressões por testes de DOM/interação e atualizar a documentação dos
  módulos afetados.

**Non-Goals:**

- Não alterar fusos, cálculo da semana, recorrência, horários, preço, moeda,
  endpoints, payloads, rotas ou regras de autorização.
- Não transformar a visibilidade do menu em guarda de rota ou mecanismo de
  segurança.
- Não redesenhar a grade inteira nem mudar as cores de cartões e legendas fora
  dos estados necessários para distinguir hoje de seleção.

## Decisions

### 1. Format only visible package-preview dates

As datas `firstDate`, `lastDate` e `sessions[].date` serão convertidas para
`dd/MM/yyyy` no ponto de apresentação. O estado da prévia e os adaptadores HTTP
continuarão armazenando e enviando as strings técnicas existentes.

Alternativa descartada: alterar a resposta simulada ou o contrato da API para
retornar datas localizadas, pois isso mistura apresentação com integração e
prejudica consumidores que dependem de ISO.

### 2. Distinguish selected date from today

O estado `isToday` continuará sendo calculado pela igualdade da chave da coluna
com a data corrente. O estado `isSelected` continuará comunicando a navegação,
mas receberá aparência própria e não poderá reutilizar a tarja verde que
identifica hoje. Quando a semana não contiver hoje, nenhuma coluna receberá o
marcador ou o estilo de hoje.

Alternativa descartada: remover o destaque da data selecionada, pois a pessoa
precisa saber qual data controla a navegação atual.

### 3. Preserve grid lines as an independent visual layer

Os divisores horizontais permanecerão em uma camada visual contínua sobre toda
a matriz, enquanto os fundos de seleção e de hoje ficarão abaixo deles. A
coluna de hoje não terá uma condição que omita suas linhas; o mesmo conjunto de
linhas deve atravessar régua e todas as colunas, inclusive quando hoje também
for a data selecionada.

Alternativa descartada: desenhar uma linha diferente dentro de cada coluna,
pois isso duplicaria a geometria e poderia criar falhas nas bordas entre dias.

### 4. Apply BASIC visibility after profile confirmation

O menu filtrará explicitamente os itens administrativos antes de renderizá-los
quando o perfil confirmado for `BASIC`: importação, Serviços, Configurações,
Profissionais e Financeiro. A mesma decisão será usada pelas duas variantes da
sidebar. Enquanto o perfil estiver carregando ou indisponível, nenhum item
administrativo exclusivo será exibido prematuramente; o restante da navegação
continua seguindo o comportamento atual.

Alternativa descartada: esconder os itens por CSS ou por texto, porque isso
manteria destinos no DOM e produziria inconsistência de acessibilidade entre
desktop e compacto.

### 5. Verify observables with role-specific fixtures

Os testes da prévia verificarão o resumo e a lista com datas como `17/12/2026`
e a preservação dos valores enviados. Os testes da agenda usarão data corrente
controlada para comparar a semana atual com uma semana anterior e verificarão
que os divisores existem na coluna de hoje e nas demais. Os testes da sidebar
usarão sessões `BASIC` e `ADMIN`, em desktop e painel compacto, verificando
ausência/presença dos rótulos e a preservação das rotas permitidas.

### 6. Expose the cell action on hover and focus

O botão transparente que ocupa a célula elegível continuará sendo a superfície
de interação e manterá seu nome acessível, mas receberá uma affordance visual
centralizada com o ícone `Plus`. A affordance será controlada pelo mesmo estado
`hoveredDayHour` usado pela célula e pelo estado de foco do próprio botão, para
que mouse, teclado e toque não criem fluxos divergentes. O botão ficará acima
da camada de divisores, sem alterar a geometria da célula ou a sobreposição dos
cartões.

Alternativa descartada: exibir um botão em todas as células, pois isso
poluiria a matriz e sugeriria uma ação em horários ocupados, passados ou ainda
não confiáveis.

### 7. Render the hover border at matrix level

A borda roxa da combinação dia/hora será renderizada como uma camada única
filha da matriz, depois das colunas, com `z-[5]` e `pointer-events-none`. A
camada usa o índice visual do dia e a geometria de `visualHourRows` para
calcular `top`, `left`, `width` e `height`. Assim, ela fica acima da camada de
grade (`z-[1]`), dos agrupamentos da hora corrente (`z-[1]`) e dos cartões
(`z-[2]`/`z-[3]`) sem alterar o conteúdo ou a área de clique.

Alternativa descartada: elevar somente o `div` da célula, pois cada borda
continuaria sujeita a conflitos de stacking context com a linha da grade e
com cartões que ocupam a mesma faixa.

### 8. Keep the package date input controlled in pt-BR

O `input type="date"` nativo será substituído por um campo de texto controlado
com `inputMode="numeric"` e máscara `dd/MM/yyyy`. O
componente manterá dois valores relacionados, mas separados:

- `startDateInput`: texto exibido e editado pela pessoa, com barras e limite de
  dez caracteres;
- `startDate`: valor técnico ISO `yyyy-MM-dd`, usado nas validações, na prévia e
  nos endpoints.

Ao digitar, somente os algarismos serão mantidos e as barras serão inseridas
automaticamente. A conversão para ISO ocorrerá apenas quando a entrada estiver
completa e representar uma data civil real; entradas incompletas ou inválidas
deixarão o valor técnico vazio e impedirão a geração da prévia. Ao abrir o
diálogo ou trocar o `initialSlot`, os dois estados serão sincronizados a partir
da data ISO recebida.

Alternativa descartada: manter `type="date"` e adicionar somente `lang="pt-BR"`,
pois a apresentação visual desse controle continua dependente da localidade
do navegador e pode permanecer em `MM/DD/YYYY`.

## Risks / Trade-offs

- [Um fundo de seleção ainda pode ocultar linhas por empilhamento visual] →
  manter a camada de grade independente, usar ordem visual explícita e testar
  tanto hoje selecionado quanto hoje não selecionado.
- [A comparação de datas pode variar com fuso do navegador] → comparar as
  strings de data civil já usadas pela agenda, sem converter a data do cabeçalho
  para um instante UTC.
- [O perfil pode chegar depois do primeiro render] → não exibir itens
  administrativos enquanto o papel não estiver confirmado e reavaliar o menu
  quando a consulta terminar.
- [Mudanças ativas de agenda/pacote podem tocar os mesmos arquivos] → manter a
  implementação pequena, atualizar somente os testes/README necessários e
  coordenar a aplicação com as changes relacionadas já registradas.

## Migration Plan

1. Implementar os formatadores de apresentação, a separação visual de hoje e
   seleção, a camada de grade e o filtro de menu por papel.
2. Atualizar testes direcionados e READMEs de agenda, pacotes e sidebar.
3. Executar testes afetados, lint, build e `openspec validate
   corrigir-formatacao-agenda-e-menu-basic --strict`.
4. Em rollback, remover os formatadores/estilos/filtros desta change; não há
   migração de dados, alteração de endpoint ou limpeza de estado persistido.
