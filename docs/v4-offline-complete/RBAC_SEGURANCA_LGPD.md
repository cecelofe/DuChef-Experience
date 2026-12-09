# RBAC, segurança e LGPD

## Papéis administrativos

`super_admin`, `operacoes`, `financeiro`, `atendimento`, `marketing`, `verificacao`, `seguranca`, `auditoria`, `suporte_seguranca`.

- Módulos visíveis: `ADMIN_ROLE_MODULES`.
- Ações sensíveis: `ROLE_ACTIONS` + `canAdminPerform(role, resource, action)`.
- Recursos incluem clients, chefs, verification, bookings, orders, couriers, events_teams, companies, catalog, marketing, finance, payouts, data_migration, security, audit.
- Ações: read, create, update, delete, approve, export.

## Regras verificadas

- Auditoria: lê/exporta, não cria/edita.
- Financeiro: opera financeiro/repasses, exporta migração, não gerencia empresas.
- Marketing: gerencia campanhas, não acessa financeiro.
- Verificação: aprova perfis, não lê clientes.
- Segurança: incidentes/bloqueios, não altera pagamentos.
- `super_admin`: acesso total.

## Isolamento de dados

- Chat: somente participantes; terceiros recebem bloqueio.
- Reserva: titular, profissional do chef ou admin.
- Inbox/badges/help/família/benefícios: filtrados pelo perfil demo.
- Cozinha: apenas reservas pagas/em preparo.
- Entregador: apenas assignments do próprio courier.
- Admin: módulos/filtros respeitam o papel selecionado.

## RLS SQL

- 95 políticas; RLS habilitada e forçada em todas as tabelas.
- Tabelas sem política negam por padrão.
- Helpers `SECURITY DEFINER` com `search_path` fixo.
- PostgreSQL genérico usa `app.current_profile_id`/`app.current_app_role`.
- Supabase usa `auth.uid()` e `profiles.auth_user_id`.
- Ações de escrita financeira e administrativa devem passar por funções/backend; o cliente nunca recebe `service_role`.

## LGPD

- Dados demo são sintéticos e identificáveis.
- Consentimentos versionados em `consents` (termos, privacidade, localização, notificações, marketing).
- Exportação e exclusão de conta têm tabelas próprias.
- `anonymize_profile` remove nome/e-mail/telefone/endereço e marca `anonymized_at`.
- Live: retenção e expiração de posições; mapa ilustrativo; GPS real opcional.
- Documentos de verificação são demo; em produção exigem criptografia, acesso restrito e política de retenção.
- Não armazenar senha em texto puro; autenticação fica fora de `profiles`.
- Nenhum segredo/credencial é versionado; `.env.example` contém apenas nomes de variáveis.

## Pendências de produção

Autenticação real, MFA para admin, rate limiting, criptografia de documentos, gestão de chaves, auditoria imutável no servidor, backup/restore testado, resposta a incidentes, contratos com operadores e revisão jurídica.
