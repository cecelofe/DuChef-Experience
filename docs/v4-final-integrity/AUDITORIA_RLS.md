# Auditoria de RLS e segurança

## Resultado

- **92 tabelas** com RLS habilitada e `FORCE ROW LEVEL SECURITY`.
- **95 políticas** na base (`POSTGRESQL_RLS.sql` / `SUPABASE_RLS.sql`).
- **101 políticas efetivas** após `SECURITY_HARDENING.sql` (novas políticas e substituições).
- Tabelas sem política explícita **negam por padrão** (inclusive `webhook_receipts` e outras tabelas futuras).
- Helpers `SECURITY DEFINER` com `search_path` fixo; funções de efeito colateral revogadas de `PUBLIC`.

## Correções de segurança

1. **Recursão em `company_users`**: a política consultava a própria tabela. Foi substituída por `app_private.is_company_member(company_id)` `SECURITY DEFINER`; empresas e centros de custo usam o mesmo helper.
2. **Aprovação profissional**: chef autenticado não pode mais alterar `approval_status`, comissão, plano, curadoria, archived, rating ou review_count. Trigger `protect_chef_admin_fields` bloqueia; admin/serviço podem.
3. **Campos administrativos do perfil**: cliente não altera `role`, `auth_user_id`, `deleted_at`, `anonymized_at` ou `demo`; trigger `protect_profile_admin_fields`.
4. **Verificação**: chef passou de `FOR ALL` para `SELECT`; escrita somente por backoffice.
5. **Entregador após encerramento**: `can_access_booking` e a política de assignments só consideram assignments ativos (`pendente`, `aceita`, `retirada`, `em_rota`); após `entregue/falha/cancelada`, o entregador perde acesso.
6. **Financeiro direto pelo cliente**: pagamentos/ledger/payouts não têm política de INSERT/UPDATE para cliente; atualização de valores/pagamento de booking é bloqueada por trigger. Cliente só pode cancelar.
7. **Administradores**: lista de `admin_users` restrita a super_admin, segurança e auditoria; papéis não recebem acesso além da matriz.
8. **Grants/colunas**: no Supabase, `authenticated` perde UPDATE/INSERT de colunas administrativas de `profiles`; funções `anonymize_profile`, `purge_expired_live_positions`, `wallet_balance_from_ledger` e `apply_commission_rule` foram revogadas de `PUBLIC`.
9. **Contexto de identidade**: `app.current_profile_id`/`app.current_app_role` devem ser definidos por backend confiável; nenhum cliente recebe SQL arbitrário. O importador SQL é executado pelo role de migração.

## Testes executados

`database/tests/SECURITY_TESTS.sql` em PostgreSQL 15, 16 e 17 descartáveis:

- membro de empresa vê colegas; outsider vê 0;
- cliente não altera o próprio papel;
- cliente não altera total da reserva;
- cliente não insere pagamento;
- chef não altera aprovação;
- chef não altera verificação;
- entregador vê 0 assignments encerrados e 1 ativo;
- execução com rollback integral.

`RLS_TESTS.sql` continua válido: cliente vê 1 reserva/perfil próprio e 0 de terceiros.

`SUPABASE_RLS_TESTS.sql` valida `auth.uid()` com JWT simulado: 1 reserva/perfil próprio e 0 vazamentos. `SUPABASE_SECURITY_TESTS.sql` valida, com JWT simulado, bloqueio de alteração de papel, total de reserva, pagamento direto e aprovação de chef.

## Limitações

- Testes comportamentais de triggers foram feitos no RLS genérico (PG15/16/17) e no Supabase com JWT simulado; não foram executados com um JWT real de todos os papéis.
- Não há teste de RLS em Supabase Cloud real.
- RLS não substitui autorização de backend para operações financeiras; ela é a última barreira.
- `platform_settings` é legível por sessões (configuração pública); dados sensíveis não devem ser colocados nela.
