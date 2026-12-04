# Prévia da configuração global de clínicas

## Estado

`/platform/clinic-settings` é uma prévia para um futuro
`SUPER_ADMIN_GLOBAL`. O perfil ainda não é emitido para contas reais pela API.
A rota e o item do menu só aparecem quando `/auth/me` confirma esse papel.

Os campos “Clínica (mock)” e “Limite de usuários USER ativos (mock)” aceitam
edição local para demonstrar o fluxo, sem consulta de configuração, botão de
salvar ou mutation. O valor ilustrativo não é o limite efetivo. A API continua
responsável pela cota da clínica.

`/configuration` é outro placeholder, reservado às configurações operacionais
da clínica.
