# Proposal

## Why

Hoje a agenda usa a unidade ativa da sessão, sem permitir ao administrador trocar a unidade exibida na própria agenda. O administrador precisa consultar, no mesmo calendário, os agendamentos de cada unidade autorizada da sua clínica.

## What Changes

- Adicionar ao topbar da rota `/appointments` um botão de seleção de unidade para sessões `ADMIN`, posicionado entre a navegação do calendário e a ação de agendamento em telas amplas.
- Mostrar a unidade selecionada e permitir escolher somente unidades da clínica retornadas pela API; iniciar pela `activeUnitId` da sessão quando ela estiver disponível no catálogo autorizado.
- Consultar novamente a agenda do período selecionado ao trocar a unidade, sem misturar resultados de unidades diferentes ou alterar a data.
- Manter a agenda de `BASIC` vinculada à unidade da sessão, sem controle de troca.
- Preservar acesso ao seletor em viewport compacta por reorganização responsiva.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `application-shell-baseline`: o topbar passa a apresentar o seletor administrativo de unidade na rota da agenda, com posição e acessibilidade responsiva definidas.
- `weekly-appointments`: a unidade escolhida passa a determinar a consulta e a identificação da agenda visível.

## Impact

- Escopo: somente visualização da agenda em `/appointments`; a seleção não altera a unidade persistida na sessão nem os fluxos de criação, pacote ou outras rotas nesta change.
- Contratos HTTP: reutilizar `/auth/me`, `GET /api/units` e `GET /api/appointments` com `unitId` e período. Nenhum endpoint, rota ou dependência nova é proposta. A API deve validar que o `unitId` consultado pertence à clínica do administrador; o frontend não é a fronteira de autorização.
- Dados e permissões: não há migração nem alteração de papel. `ADMIN` escolhe entre unidades da própria clínica; `BASIC` continua restrito à unidade autorizada. A change ativa `relacionar-usuarios-unidades-clinicas` especifica o isolamento no servidor e é uma dependência contratual para múltiplas unidades.
- Premissa de escopo: “escolher a clínica” foi interpretado como escolher a **unidade da clínica** (Matriz/Filial), pois a identidade operacional atual pertence a um único tenant. Alternância entre clínicas/tenants distintos permanece fora de escopo e exigiria nova decisão de produto e contrato de autorização.
