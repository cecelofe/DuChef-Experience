# Relatório de compatibilidade e instalação

## Versão mínima

**PostgreSQL 15+**. O schema usa views com `security_invoker = true`, recurso disponível a partir do PostgreSQL 15. PostgreSQL 14 e anteriores **não são declarados compatíveis** e não foram testados.

## Matriz executada

| Versão | Instalação | RLS + hardening | Seed demo | Integridade | Financeiro | RLS | Segurança | Round-trip |
|---|---|---|---|---|---|---|---|---|
| PostgreSQL 15.20 (alpine) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| PostgreSQL 16.16 (alpine) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (banco sem DEMO_SEED) |
| PostgreSQL 17.6 (imagem Supabase) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ Supabase RLS |

Todos os ambientes foram containers locais descartáveis, sem conexão remota. O round-trip deve ocorrer em banco com schema + referência, sem `DEMO_SEED`; importar sobre o seed demo gera conflito explícito de e-mail, que não é mascarado.

## Instaladores

- `INSTALL_POSTGRESQL.sql`: psql com `\ir`; instala migrações, RLS genérica, hardening e referência. Testado via `psql -f` em PG15/16.
- `INSTALL_SUPABASE.sql`: SQL puro, sem meta-comandos psql; testado em banco PostgreSQL 17 com `auth.uid()` de teste.
- `FULL_SCHEMA.sql`: schema consolidado, sem RLS/hardening/seeds.
- `database/scripts/generate.mjs`: gera deterministicamente `FULL_SCHEMA`, `INSTALL_POSTGRESQL`, `INSTALL_SUPABASE`, `SUPABASE_RLS`, funções e views a partir das migrações/políticas. Rodar duas vezes produz o mesmo conteúdo.

## Separação de dados

- `seeds/REFERENCE_DATA.sql`: modalidades, categorias, alergênicos, planos e comissão padrão; seguro para ambientes não produtivos.
- `seeds/DEMO_SEED.sql`: opcional, sintético; nunca automático.
- Dados de produção futura: fora do pacote; ausência de dados artificiais é intencional.

## Rollback e restauração

1. Antes de qualquer instalação, gerar backup: `pg_dump -Fc`.
2. Aplicar schema/seed em banco descartável primeiro.
3. Validar com `INTEGRITY_TESTS`, `FINANCIAL_TESTS`, `RLS_TESTS` e `SECURITY_TESTS`.
4. Em falha, restaurar o dump em banco novo (`pg_restore`) e trocar a conexão; não executar `DROP` em produção.
5. Não há migrações “down” destrutivas; o rollback é por backup/restauração e migração corretiva versionada.
6. Teste executado: `pg_dump`/`pg_restore` do round-trip PG15 preservou 303 reservas, 150 chefs e 25 empresas.

## Limitações

- Não testado em PostgreSQL 14, 18 ou Supabase Cloud.
- `security_invoker` exige PG15+; versões antigas exigem adaptação das views.
- O contexto de identidade RLS deve ser definido por backend confiável; não é seguro permitir SQL arbitrário ao cliente.
