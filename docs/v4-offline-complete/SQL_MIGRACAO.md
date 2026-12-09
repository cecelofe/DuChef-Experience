# SQL e migração

## Pacote

`database/` contém PostgreSQL como referência, com núcleo portável e variante Supabase.

- `migrations/0001…0013`: schema versionado.
- `schema/FULL_SCHEMA.sql`: consolidado gerado (sem seeds).
- `INSTALL_POSTGRESQL.sql`: psql com `\ir` (não roda em SQL Editor).
- `INSTALL_SUPABASE.sql`: SQL puro para SQL Editor (schema + RLS Supabase + referência).
- `policies/POSTGRESQL_RLS.sql` e `policies/SUPABASE_RLS.sql`: **95 políticas**.
- `functions/DOMAIN_FUNCTIONS.sql`: triggers/funções.
- `views/ADMIN_VIEWS.sql`: 9 views.
- `seeds/REFERENCE_DATA.sql`: modalidades, categorias, alergênicos, planos e comissão padrão.
- `seeds/DEMO_SEED.sql`: opcional, sintético, nunca automático.
- `tests/INTEGRITY_TESTS.sql`, `FINANCIAL_TESTS.sql`, `RLS_TESTS.sql`.

## Cobertura

Identidade/perfis, papéis administrativos e permissões; catálogo, chefs, menus, pratos, ingredientes e alergênicos; disponibilidade; famílias e empresas; propostas e recorrências; reservas, sacola, eventos/equipes, contratos; entregadores, assignments, tentativas; Live e posições; conversas/mensagens; suporte; pagamentos, ledger imutável, carteiras, comissões, payouts, estornos, disputas e saques; cupons, fidelidade, vales, planos e assinaturas; estoque, lotes, movimentos, perdas, receitas, equipamentos e compras; avaliações e moderação; campanhas, conteúdo, notificações; verificação/documentos; consentimentos, exportação e exclusão LGPD; settings versionadas; auditoria; idempotência, outbox e webhooks.

## Decisões

- Dinheiro em `BIGINT` centavos; nenhum `float` monetário.
- `ledger_entries` append-only com trigger que bloqueia UPDATE/DELETE.
- `bookings` tem triggers de janela e consistência financeira.
- Review visível exige booking concluído do mesmo chef.
- RLS habilitada e forçada em todas as tabelas; tabelas sem política negam por padrão.
- Helpers de RLS são `SECURITY DEFINER` para evitar recursão; o owner deve ter `BYPASSRLS` (role de migração), e o app usa role separado.
- Supabase usa `auth.uid()` e `profiles.auth_user_id`; trigger de `auth.users` não é incluído e deve ser criado no projeto real.
- Seeds de referência são seguros; demo é opcional.

## Execução

```bash
# PostgreSQL descartável
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/INSTALL_POSTGRESQL.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/INTEGRITY_TESTS.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/FINANCIAL_TESTS.sql
# após DEMO_SEED:
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/RLS_TESTS.sql
```

## Status de execução

**Executado em 2026-12-09 em PostgreSQL 17.6 descartável local** (container Docker com imagem Supabase, sem conexão remota):

| Etapa | Resultado |
|---|---|
| `FULL_SCHEMA.sql` | ✅ executado |
| `INSTALL_POSTGRESQL.sql` | ✅ executado via psql com `\ir` |
| `POSTGRESQL_RLS.sql` | ✅ 95 políticas |
| `REFERENCE_DATA.sql` / `DEMO_SEED.sql` | ✅ executados |
| `INTEGRITY_TESTS.sql` | ✅ OK |
| `FINANCIAL_TESTS.sql` | ✅ OK |
| `RLS_TESTS.sql` | ✅ 1 reserva/perfil próprio; 0 vazamentos |
| `INSTALL_SUPABASE.sql` | ✅ executado em banco novo com `auth.uid()` de teste |
| `SUPABASE_RLS_TESTS.sql` | ✅ 1 reserva/perfil próprio; 0 vazamentos |
| SQL exportado pelo app | ✅ importado em banco limpo: 303 reservas, 150 chefs, 25 empresas, 40 eventos, 3 pedidos, 8 itens |
| Integridade/financeiro pós-importação | ✅ OK |

Correções encontradas durante a execução: GUC `app.current_role` conflitava com palavra reservada e foi renomeado para `app.current_app_role`; o arquivo Supabase precisou incluir o bloco de `ENABLE/FORCE RLS`; o seed demo tinha colunas inexistentes e foi corrigido; a view de performance foi reescrita com `LATERAL` para evitar fan-out.

Ainda pendente: PostgreSQL 14/15/16, projeto Supabase Cloud, backup/restore real e revisão de RLS com usuários reais. O container foi destruído após os testes.
