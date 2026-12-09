# Relatório de testes — V4 Final Integrity

## App

| Suíte | Resultado |
|---|---|
| `npx tsc --noEmit` | ✅ |
| `npm run lint` | ✅ |
| `npm test` | ✅ **27/27** (24 preservados + 3 novos de integridade) |
| `npx expo export --platform web` | ✅ |
| Playwright E2E | ✅ **36/36** (32 preservados + 4 cruzados; execução integral 8,9 min) |
| Demo Center | ✅ **47 cenários** |
| Matriz responsiva | ✅ 36 rotas × 3 viewports |
| Módulos Admin | ✅ 29/29 abertos e ações-chave exercitadas |

### Novos testes de domínio

- SHA-256 real (vetores `abc` e vazio), serialização canônica e UUID v5.
- Manifesto de exportação, rejeições explícitas e SQL com `ON CONFLICT (id) DO UPDATE`.
- Snapshot local com checksum, prévia e detecção de adulteração.

### Novos testes E2E

- Campanha criada no Admin aparece na Home.
- Empresa criada/ativada no Admin aparece nos eventos corporativos.
- Pedido da sacola aparece na fila do entregador.
- Snapshot local é exportado, validado e importado.

## SQL

| Teste | PG15 | PG16 | PG17/Supabase |
|---|---|---|---|
| `FULL_SCHEMA` / `INSTALL_POSTGRESQL` | ✅ | ✅ | ✅ |
| `INSTALL_SUPABASE` | — | — | ✅ |
| `INTEGRITY_TESTS` | ✅ | ✅ | ✅ |
| `FINANCIAL_TESTS` | ✅ | ✅ | ✅ |
| `RLS_TESTS` | ✅ | ✅ | ✅ |
| `SECURITY_TESTS` | ✅ | ✅ | ✅ (RLS genérica) |
| `SUPABASE_RLS_TESTS` | — | — | ✅ |
| `SUPABASE_SECURITY_TESTS` | — | — | ✅ |
| Round-trip SQL exportado | ✅ | ✅ | ✅ |
| Importação repetida | ✅ | ✅ | ✅ |
| Backup/restore | ✅ | — | — |
| Arquivo inválido | ✅ rollback | — | — |

## iOS Simulator

iPhone 18 Pro (iOS 27.2), Expo Go 58.0.7: Home e Admin carregados e capturados em `ios-home.png` e `ios-admin.png`. Android Emulator/ADB não está disponível nesta máquina.

## Evidências

- `docs/v4-final-integrity/RELATORIO_IMPORTACAO_EXPORTACAO.md`
- `docs/v4-final-integrity/RELATORIO_COMPATIBILIDADE.md`
- `docs/v4-final-integrity/AUDITORIA_RLS.md`
- `docs/complete-experience-v3-5/quality-gate/` (screenshots e auditorias)
- Logs locais em `/tmp/qa-*`, `/tmp/final15-*`, `/tmp/final16-*`, `/tmp/roundtrip-*`, `/tmp/supa-*`.

## Limitações

- iOS Simulator executado (Home/Admin); Android não executado por ausência de Emulator/ADB.
- Supabase Cloud e banco remoto não foram conectados.
- Testes SQL de triggers no Supabase não cobrem um JWT real de todos os papéis.
