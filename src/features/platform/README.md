# Configuração global de clínicas

## Estado

`/platform/clinic-settings` é uma área restrita ao perfil
`SUPER_ADMIN_GLOBAL`. O perfil é confirmado por `/auth/me` antes de consultar
clínicas.

 A tela consulta `GET /api/platform/clinics`, permite selecionar uma clínica e
salva `maxActiveUsers` por `PATCH /api/platform/clinics/{id}/settings`. A cota
conta somente `USER` ativos; a API preserva contas existentes quando o limite
diminui e controla novas vagas.

O login específico da plataforma fica em `/platform/sign-in` e usa
`POST /auth/platform/login`. O frontend não armazena tokens.

`/configuration` é outro placeholder, reservado às configurações operacionais
da clínica.
