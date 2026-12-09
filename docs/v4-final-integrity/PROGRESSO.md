# PROGRESSO — Missão 09 (V4 Final Integrity)

**Worktree:** `~/Downloads/DuChef-V4-QA`
**Branch:** `quality/duchef-v4-final-integrity`
**Base:** `a27730e00e2fa433bf4953870874653ae77e0c7a`
**Data:** 2026-12-09

## Checkpoints

- [x] Worktree e branch independentes criados.
- [x] Auditoria administrativa e matriz de ações.
- [x] Correções cruzadas: campanha → Home, empresa → eventos, pedido → entregador, estoque → ficha técnica.
- [x] Exportação com SHA-256 real, UUID v5, serialização canônica e manifesto de contagens/rejeições.
- [x] Importação SQL com upsert explícito por `id`, sem `ON CONFLICT DO NOTHING`.
- [x] Snapshot local validado com SHA-256, prévia, aplicação e detecção de adulteração.
- [x] RLS: recursão de `company_users`, aprovação de chef, campos de perfil, verificação, entregador encerrado, financeiro e grants.
- [x] Compatibilidade PostgreSQL 15, 16 e 17 em containers descartáveis.
- [x] Round-trip completo, importação repetida e restore de backup.
- [x] Matriz de 92 tabelas e documentação final.
- [x] ZIP do pacote SQL e PR (fechamento; commit/tag/hash registrados na entrega).

## Evidências rápidas

- 27 testes de domínio.
- **36/36 testes E2E** (32 preservados + 4 cruzados).
- 47 cenários Demo Center.
- iOS Simulator (iPhone 18 Pro, Expo Go 58.0.7): Home e Admin carregados.
- 92 tabelas, 101 políticas RLS efetivas após hardening.
- 36 entidades locais exportadas; 1 parcial (avaliações sem booking); 55 tabelas futuras.
- Round-trip PG15: 303 reservas, 150 chefs, 25 empresas, 40 eventos, 3 pedidos, 8 itens de estoque.
- Backup/restore PG15: mesmas contagens.

## Limitações

- Nenhum Supabase Cloud, banco remoto, API ou pagamento real.
- iOS/Android não executados nesta rodada (toolchains indisponíveis).
- Tabelas futuras não recebem dados artificiais.
- A importação SQL usa upsert demonstrativo; produção exige backend/autenticação e revisão de migração.
