# Relatório de importação e exportação

## Exportador

- `src/services/demoExport.ts` é puro (não importa React Native); `saveTextFile` foi separado em `src/services/fileSave.ts`.
- UUIDs são **UUID v5** derivados de SHA-256 de `namespace:id`; o perfil usa o id estável `active-client`, nunca e-mail.
- Serialização canônica: `json-stable-keys-v1` (`src/services/sha256.ts`).
- Checksum: **SHA-256 real de 64 hex**, sobre metadata + idMap + counts + collections + manifesto (sem o próprio checksum).
- Manifesto por entidade: origem, exportados, elegíveis SQL, rejeitados SQL, motivos.
- Rejeições não são silenciosas: as 802 avaliações sem `booking_id` permanecem no JSON e são listadas em `manifest.rejections`; o SQL informa a exclusão e o motivo `sem_booking_id_elegivel`.
- A exportação por domínio usa `subsetExport`, recalculando manifesto/checksum.
- O manifesto de schema (`schemaManifest`) não contém dados.
- O snapshot local (`src/services/localSnapshot.ts`) tem SHA-256, prévia, contagens e detecção de adulteração.

## Contagens do pacote demonstrativo

| Métrica | Valor |
|---|---:|
| Registros de origem | 2.695 |
| Registros exportados no JSON | 2.695 |
| Elegíveis ao SQL | 1.893 |
| Rejeitados no SQL (avaliações sem booking) | 802 |
| Entidades locais exportadas | 36 |
| Entidades parciais | 1 (`reviews`) |
| Tabelas futuras/derivadas | 55 |

## SQL

- `bundleToSql` gera staging JSON + `INSERT ... ON CONFLICT (id) DO UPDATE SET` apenas para as colunas presentes no payload, sem sobrescrever campos ausentes com `NULL`/defaults.
- **Não usa `ON CONFLICT DO NOTHING`**; conflitos são atualizados explicitamente, sem descarte silencioso.
- Ordem respeita dependências (perfil → catálogo → chefs → pratos → reservas/propostas → empresas/eventos/equipes → financeiro demonstrativo → sacola → entregas → settings/auditoria).
- `jsonb_populate_recordset` + `quote_literal` evitam interpolação insegura.
- O cabeçalho contém checksum, canonicalização, totais e rejeições.

## Round-trip PostgreSQL 15 local

Banco vazio + `INSTALL_POSTGRESQL.sql` (schema + RLS + hardening + referência) + SQL exportado pelo app:

| Entidade | Contagem |
|---|---:|
| Reservas | 303 |
| Chefs | 150 |
| Empresas | 25 |
| Eventos | 40 |
| Pedidos de sacola | 3 |
| Itens de estoque | 8 |
| Receitas | 3 |
| Entregadores | 6 |
| Assignments | 3 |
| Avaliações | 0 no SQL (802 rejeitadas explicitamente) |

- `INTEGRITY_TESTS.sql` — OK.
- `FINANCIAL_TESTS.sql` — OK.
- Importação repetida do mesmo SQL — OK, idempotente por id.
- Arquivo inválido (`uuid` inválido) — transação abortada; contagem de perfis permaneceu 1.
- Backup/restore: `pg_dump -Fc` + `pg_restore` em banco novo → 303 reservas, 150 chefs, 25 empresas.

## Limitações

- O SQL exportado é um pacote demonstrativo; não é uma migração de produção.
- A rejeição de 802 avaliações é intencional e visível; não foram fabricadas reservas concluídas para “aprovar” esses registros.
- O round-trip foi validado em PostgreSQL 15/16/17 descartáveis locais; não em Supabase Cloud.
