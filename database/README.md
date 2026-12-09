# DuChef V4 — Pacote de Banco de Dados

Este diretório contém o schema PostgreSQL de referência e as variantes de instalação para PostgreSQL genérico e Supabase. **Nenhum banco externo, Supabase Cloud ou serviço pago está conectado ao aplicativo.** O proprietário decide quando e onde instalar.

## Estrutura

| Arquivo | Execução | Conteúdo |
|---|---|---|
| `migrations/0001…0013` | psql ou ferramenta de migração | Schema versionado por domínio, funções, triggers e views |
| `schema/FULL_SCHEMA.sql` | psql/SQL Editor | Concatenação gerada das migrações (sem seeds) |
| `INSTALL_POSTGRESQL.sql` | **somente psql** (`\ir`) | Instala schema, RLS PostgreSQL e dados de referência |
| `INSTALL_SUPABASE.sql` | SQL Editor | Schema + RLS Supabase + dados de referência, em SQL puro |
| `policies/POSTGRESQL_RLS.sql` | psql | RLS genérica com `app.current_profile_id`/`app.current_app_role` |
| `policies/SUPABASE_RLS.sql` | Supabase | RLS com `auth.uid()` e `profiles.auth_user_id` |
| `policies/SECURITY_HARDENING.sql` | psql/Supabase | Anti-recursão de `company_users`, triggers de campos administrativos e grants |
| `functions/DOMAIN_FUNCTIONS.sql` | psql | Funções e triggers de domínio (cópia de 0012) |
| `views/ADMIN_VIEWS.sql` | psql | Views administrativas (cópia de 0013) |
| `seeds/REFERENCE_DATA.sql` | qualquer | Modalidades, categorias, alergênicos, planos e regra padrão |
| `seeds/DEMO_SEED.sql` | **opcional** | Dados fictícios mínimos; nunca carregar em produção |
| `tests/*.sql` | psql | Integridade, financeiro, RLS, segurança de triggers e Supabase |
| `scripts/generate.mjs` | Node | Gera deterministicamente schema/instaladores/RLS |

`FULL_SCHEMA.sql`, `INSTALL_POSTGRESQL.sql`, `INSTALL_SUPABASE.sql` e `SUPABASE_RLS.sql` são **gerados** por `node database/scripts/generate.mjs`. Edite as fontes e regenere; não edite consolidados manualmente.

## Versão mínima

**PostgreSQL 15+**, por causa das views com `security_invoker`. PostgreSQL 14 e anteriores não são suportados nem declarados compatíveis.

## Ordem de dependências

`0001 extensões/tipos → 0002 identidade/perfis → 0003 catálogo → 0004 clientes/famílias/empresas → 0005 propostas/recorrências → 0006 reservas/pedidos/eventos/entregas/live/chat/suporte → 0007 financeiro/promoções/fidelidade/planos → 0008 estoque/receitas/avaliações → 0009 marketing/notificações/configurações/privacidade → 0010 idempotência/outbox → 0011 índices/triggers → 0012 funções/triggers → 0013 views`.

## PostgreSQL genérico

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/INSTALL_POSTGRESQL.sql
```

A aplicação deve, por transação, definir:

```sql
SET LOCAL app.current_profile_id = '<uuid do perfil>';
SET LOCAL app.current_app_role = 'client|pro|admin|courier';
```

As funções de RLS são `SECURITY DEFINER` para evitar recursão de políticas. O proprietário dessas funções (role que executa a migração) precisa ser um role com `BYPASSRLS` — por exemplo, o superusuário de migração. A aplicação deve conectar com um role separado, sem `BYPASSRLS`. Defina o contexto por sessão apenas em backend confiável; nunca permita SQL arbitrário ao cliente.

## Supabase

1. Crie um projeto **descartável** de staging.
2. Abra o SQL Editor e execute `database/INSTALL_SUPABASE.sql` (schema + RLS + hardening + referência).
3. **Não** execute `DEMO_SEED.sql` em produção; apenas em staging local/descartável.
4. Configure no app apenas `EXPO_PUBLIC_SUPABASE_URL` e a chave **anon**; nunca `service_role` no cliente.
5. Crie um trigger de `auth.users` → `profiles` no projeto real (não incluído neste pacote) e preencha `profiles.auth_user_id`.
6. Revise as políticas de RLS com testes reais por usuário antes de qualquer dado real.

O arquivo Supabase não contém `\i`, `\set` ou comandos exclusivos do psql.

## Dados e dinheiro

- Valores monetários são `BIGINT` em centavos (`*_cents`). Não há `float` para dinheiro.
- `ledger_entries` é append-only; correções exigem lançamento compensatório.
- `bookings` valida comissão + líquido = bruto e total = bruto + taxa − desconto.
- Reservas usam `EXCLUDE USING gist` para impedir sobreposição por chef, incluindo preparo/deslocamento.
- `reviews` exige booking concluído do mesmo chef para ficar visível.
- `idempotency_keys`, `outbox_events` e `webhook_receipts` preparam pagamentos/webhooks reais.

## RLS

- Todas as tabelas `public` têm RLS habilitada e `FORCE ROW LEVEL SECURITY`.
- Tabelas sem política explícita **negam por padrão**.
- Papéis administrativos: `super_admin`, `operacoes`, `financeiro`, `atendimento`, `marketing`, `verificacao`, `seguranca`, `auditoria`, `suporte_seguranca`.
- A matriz de módulos está no app (`src/services/privacyAndAudit.ts`) e deve ser espelhada no backend.

## Testes

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/INTEGRITY_TESTS.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/FINANCIAL_TESTS.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/RLS_TESTS.sql   # requer DEMO_SEED
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/SECURITY_TESTS.sql
# Supabase descartável, após INSTALL_SUPABASE + DEMO_SEED:
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/SUPABASE_RLS_TESTS.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/tests/SUPABASE_SECURITY_TESTS.sql
```

**Status de execução (2026-12-09):** o pacote foi executado com sucesso em **PostgreSQL 15, 16 e 17 descartáveis locais**, sem conexão remota:

- `FULL_SCHEMA.sql`, `INSTALL_POSTGRESQL.sql`, `INSTALL_SUPABASE.sql`: OK.
- `POSTGRESQL_RLS.sql` (95 políticas) + `SECURITY_HARDENING.sql` (101 efetivas): OK.
- `REFERENCE_DATA.sql` + `DEMO_SEED.sql`: OK.
- `INTEGRITY_TESTS.sql`, `FINANCIAL_TESTS.sql`, `RLS_TESTS.sql`, `SECURITY_TESTS.sql`: OK em PG15/16/17.
- `SUPABASE_RLS_TESTS.sql` e `SUPABASE_SECURITY_TESTS.sql`: OK com JWT simulado.
- Round-trip e importação repetida do SQL exportado: OK.
- Backup/restore: OK.

Ainda não houve execução em um projeto Supabase Cloud real. PostgreSQL 14 e anteriores não são suportados. Ver `docs/v4-final-integrity/RELATORIO_COMPATIBILIDADE.md`.

## Seeds

- `REFERENCE_DATA.sql`: seguro e idempotente para ambientes não produtivos.
- `DEMO_SEED.sql`: opcional, sintético, nunca automático. Produção não deve carregar dados fictícios.

## Dados reais

Antes de produção: autenticação real, trigger de perfil, RLS testada por usuário, backups, criptografia de documentos, retenção LGPD, monitoramento, PSP/webhooks idempotentes e revisão jurídica. Ver `docs/v4-offline-complete/BACKLOG_PRODUCAO.md`.
