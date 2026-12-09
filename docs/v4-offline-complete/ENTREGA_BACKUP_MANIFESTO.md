# Entrega, backup e manifesto

## Identificação

- Projeto: DuChef
- Missão: **V4 — Offline Complete Admin & SQL Migration Ready**
- Worktree: `~/Downloads/DuChef-V4-Offline`
- Branch: `feature/duchef-v4-offline-admin-sql`
- Base aprovada: `quality/duchef-v3-5-final-gate` @ `60473ff05902f0ce8a26ba5d1b47518c501cbb0c`
- PRs anteriores preservados: #2, #3, #4, #5
- Merge automático: **não**

## Conteúdo

- App V4 com Admin modular, dashboard, persistência local, courier, estoque Pro, exportação.
- `database/` com migrações, schema consolidado, RLS, funções, views, seeds e testes.
- `docs/v4-offline-complete/` com 15 documentos e diagrama ER.
- Evidências E2E/screenshots.
- `.env.example` sem credenciais.
- `PROGRESSO.md`.

## Validação

- 24 testes de domínio.
- 32 testes E2E (incluindo exportação SQL e novas telas).
- 36 rotas × 3 viewports.
- 47 cenários.
- SQL executado em PostgreSQL 17.6 descartável local, incluindo `INSTALL_POSTGRESQL`, `INSTALL_SUPABASE`, RLS genérica/Supabase e importação do SQL exportado pelo app.
- Nenhuma execução em Android; iOS V4 não recapturado; Supabase Cloud não conectado.

## Backup

- ZIP: `DuChef-V4-Offline-2026-12-09.zip`.
- SHA-256: registrado no arquivo externo `DuChef-V4-Offline-2026-12-09.zip.sha256`.
- Cópia externa: `~/Library/Mobile Documents/com~apple~CloudDocs/DuChef-Backups/`, verificada por SHA-256.
- Manifesto de arquivos: `docs/v4-offline-complete/MANIFEST_SHA256.txt` dentro do pacote.

## Commits/tag/PR

- Commit da entrega: `5c87c661fff45f169c6ee065ead5b0db94569b59`.
- Tag: `duchef-v4-offline-admin-sql`.
- PR: [#6](https://github.com/cecelofe/DuChef-Experience/pull/6), aberto sem merge automático; base `quality/duchef-v3-5-final-gate`.

## Limitações

- PostgreSQL validado apenas na versão 17.6.
- SQL não aplicado em banco remoto.
- Nenhum dado real, pagamento real ou API externa.
- Não há certificação de produção; ver `BACKLOG_PRODUCAO.md`.
