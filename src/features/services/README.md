# Feature `services`

## Objetivo

Permitir que administradores mantenham o catálogo de Serviços oferecidos da
clínica, usando a tabela `SERVICE_OFFERING` e preservando as relações existentes
com profissionais, agendamentos, pacotes e contratos.

## Rota e acesso

A tela administrativa fica em `/services/offerings`, no submenu “Serviços”.
Somente `ADMIN` pode criar, editar ou excluir. `BASIC` continua podendo
consultar o catálogo operacional usado pelos selects de agenda e pacotes, mas
não recebe controles de mutation na tela administrativa.

## Dados e contrato administrativo

| Operação | Endpoint |
| --- | --- |
| Listar/filtrar | `GET /api/service-offerings?page&size&name&durationMinutes&capacity` |
| Detalhar | `GET /api/service-offerings/{id}` |
| Criar | `POST /api/service-offerings` |
| Editar | `PATCH /api/service-offerings/{id}` |
| Excluir | `DELETE /api/service-offerings/{id}` |

Cada serviço possui `id`, `name`, `durationMinutes`, `price` e `capacity`. A
duração aceita valores inteiros de 1 a 480 minutos, o preço é não negativo com
duas casas decimais e a capacidade fica entre 1 e 10. O nome é único dentro da
clínica.

A listagem usa resposta paginada com `content`, `page`, `size`,
`totalElements`, `totalPages` e `last`. O catálogo legado `GET /api/services`
permanece separado e compatível com agenda, profissionais e pacotes.

## Interface

A tela usa filtros explícitos de nome, duração e capacidade, grade com Nome,
Duração, Preço, Capacidade e Ações, detalhe contextual, modal de criação/edição
e confirmação de exclusão. Estados de carregamento, erro recuperável e lista
vazia são comunicados sem apagar o contexto da consulta.

Um serviço só pode ser excluído quando não tiver referências. A API retorna
conflito para serviços associados a profissionais, agendamentos, pacotes ou
contratos; não há exclusão em cascata nem status ativo/inativo nesta feature.

## Verificação

Os testes da feature cobrem normalização da resposta, validação de formulário,
filtros, paginação, detalhe, mutations, acesso `BASIC` e preservação do
catálogo operacional. A autorização definitiva e a integridade referencial
continuam sob responsabilidade da API.
