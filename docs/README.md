# Documentação técnica

Este diretório concentra os documentos transversais do sistema. Os detalhes locais ficam nos arquivos `README.md` de cada módulo relevante.

## Documentos oficiais

- [Desenvolvimento SDD com OpenSpec e CodeGraph](SDD-OpenSpec-CodeGraph.md): instalação, fluxo obrigatório, linha de base e comandos.
- [Arquitetura do Sistema](Arquitetura%20do%20Sistema.md): estrutura técnica, dependências, regras, riscos e diretrizes.
- [Objetivo do sistema](Objetivo%20do%20sistema.md): propósito, atores, funcionalidades e fluxos de negócio comprovados pelo código.
- [Requisitos do MVP](Requisitos%20do%20MVP.md): decisões confirmadas de produto, permissões, cadastros, agenda, modelo multi-tenant e corte das etapas.
- [Migração de TanStack React Query para RTK Query](Migracao-React-Query-para-RTK-Query.md): plano técnico de migração, com comparações "antes" e "agora". Documento planejado; não descreve código já entregue.
- [Usuários e unidades clínicas](Usuarios-e-Unidades-Clinicas.md): contrato de escopo por unidade, migração, endpoints e integração de interface.
- [Acesso ao banco de produção via túnel SSH](acesso-banco-producao-via-tunel-ssh.md): topologia, passo a passo, configuração do cliente PostgreSQL e cuidados de segurança.
- [Guia de domínio do frontend e API](GUIA-DOMINIO-COMPRIZ-API.md): publicação de `compromiz.com.br`, CNAME da API, Caddy, TLS, CORS, cookies, Vercel e validação do login.
- [Refatoração da página de login](refacto-pagina-login.md): passo a passo da branch `refacto/pagina-login`, comparativos antes/agora, códigos, testes e limites do login/cadastro visual.
- [Implementação de Serviços oferecidos](IMPLEMENTACAO-GERENCIAR-SERVICOS-OFERECIDOS.md): passo a passo completo da change `gerenciar-servicos-oferecidos` no frontend e backend, com contratos, códigos, comparativos antes/agora, integridade, cache e verificações.
- [Implementação do histórico de pacotes contratados no paciente](IMPLEMENTACAO-CHANGE-EXIBIR-PACOTES-CONTRATADOS-NO-PACIENTE.md): passo a passo da change no frontend e na API irmã, com códigos novos, comparativos antes/agora, caminhos e linhas, testes e limites observados.
- [Implementação visual dos modais de paciente, pacotes e atendimentos](IMPLEMENTACAO-CHANGE-REFINAR-MODAIS-PACIENTE-PACOTES-ATENDIMENTOS-FRONTEND.md): passo a passo da change no frontend, com código anterior e atual, caminhos, linhas, decisões visuais, testes e limites observados.
- [Implementação da agenda mobile](IMPLEMENTACAO-CHANGE-REFATORAR-AGENDA-MOBILE.md): passo a passo completo da change `refatorar-agenda-mobile`, com comparativos antes/agora, códigos, arquitetura responsiva, testes, validações e pendências visuais.
- [Implementação reestruturada da agenda mobile — versão 3](IMPLEMENTACAO-CHANGE-REFATORAR-AGENDA-MOBILE-REESTRUTURADO-VERSAO-3.md): versão ampliada e atualizada do guia da change `refatorar-agenda-mobile`, preservando o registro-base e detalhando os refinamentos aplicados de topo, régua, `Iniciar todos` e `Status`, com código anterior, código atual, testes, validações e bloqueio visual documentado.
- [Implementação da seleção de unidade da agenda pelo administrador](IMPLEMENTACAO-SELECIONAR-UNIDADE-DA-AGENDA-PELO-ADMIN.md): guia da change com código novo completo, comparativos antes/hoje, testes, caminhos e linhas, inspeção do backend e pendência de validação HTTP.
- [Implementação da importação CSV de pacientes no frontend](IMPLEMENTACAO-IMPORTAR-LISTAGEM-PACIENTES-CSV-FRONTEND.md): passo a passo da change `importar-listagem-pacientes-csv`, com arquivos novos completos, comparativos antes/agora, caminhos, linhas, contrato HTTP, testes e limites observados.

## Regra de interpretação

`Objetivo do sistema.md` e `Arquitetura do Sistema.md` registram o código executável do commit-base. `Requisitos do MVP.md` registra o comportamento aprovado para implementação. Os READMEs dos módulos relacionam ambos e não devem apresentar uma intenção futura como funcionalidade pronta.

## Critério de atualização

Esta documentação foi produzida a partir do commit `62ac47e`, analisado em 6 de agosto de 2026. A fonte de verdade continua sendo o código executável, seus imports, rotas, chamadas HTTP e configurações.

Ao alterar o sistema:

1. atualize o README da pasta cuja responsabilidade mudou;
2. atualize o mapa de módulos e as dependências em `Arquitetura do Sistema.md` se a mudança atravessar fronteiras;
3. atualize `Objetivo do sistema.md` somente quando um fluxo de negócio mudar de fato;
4. classifique claramente itens parciais, órfãos e hipóteses;
5. mantenha as regras próprias do módulo alinhadas a `Requisitos do MVP.md`;
6. execute `npm run build` e `npx eslint src vite.config.ts`;
7. revise rotas, chamadas HTTP e imports com `rg` antes de declarar um comportamento implementado.

## Padrão mínimo dos READMEs de módulo

Cada documento local deve manter: objetivo, responsabilidades, funcionalidades existentes, dependências internas e externas, módulos relacionados, pontos de entrada, fluxos de entrada, arquivos críticos, regras próprias confirmadas e débitos técnicos.
