# Testes e evidências

## App

| Camada | Quantidade | Status |
|---|---:|---|
| Testes de domínio | 24 | ✅ executados |
| E2E Playwright | 32 | ✅ executados |
| Rotas visuais × viewports | 36 × 3 | ✅ executadas, 0 overflow/erro |
| Cenários Demo Center | 47 | ✅ abertos individualmente |
| Typecheck | — | ✅ `tsc --noEmit` |
| Lint | — | ✅ `eslint .` |
| Build Web | — | ✅ `expo export --platform web` |

Observação: uma execução intermediária teve falha de seletor ambíguo em Benefícios (`Pontos demo` também casava com “Ledger local de pontos demonstrativo”). O seletor foi corrigido e a suíte final de 32 testes foi executada integralmente.

## Novos testes V4

- `V4 repositório local tipado` — versão 4, 3 famílias, 25 empresas, 40 eventos, 30 equipes, 5 campanhas, 2 vales, 2 contas, 8 itens, 3 receitas, 3 pedidos, 6 entregadores, 3 assignments; IDs únicos; limites de centro de custo; totais da sacola; pontos 101.
- `V4 matriz de permissões` — ações por papel, incluindo auditoria, marketing, financeiro e verificação.
- `e2e/v4-offline.spec.ts` — exportação JSON, empresa persistida, membro de família, estoque do Pro e entrega com PIN.

## Comandos

```bash
npx tsc --noEmit
npm run lint
npm test
npx expo export --platform web
npx playwright test
```

## Evidências visuais

`docs/complete-experience-v3-5/quality-gate/screenshots/{desktop,tablet,mobile}/`:

- 36 rotas, incluindo courier, pro-inventory, data migration, companies, orders e couriers.
- Contact sheets em `docs/complete-experience-v3-5/quality-gate/`.
- JSON: `routes-audit.json`, `scenario-results.json`.

## SQL

Executados em **PostgreSQL 17.6 descartável local** (container Supabase, sem conexão remota):

- `FULL_SCHEMA.sql` — OK.
- `POSTGRESQL_RLS.sql` — OK (95 políticas).
- `REFERENCE_DATA.sql` + `DEMO_SEED.sql` — OK.
- `INTEGRITY_TESTS.sql` — OK.
- `FINANCIAL_TESTS.sql` — OK.
- `RLS_TESTS.sql` — OK (1 reserva/perfil próprio; 0 vazamentos).
- `INSTALL_SUPABASE.sql` — OK em banco novo, com `auth.uid()` de teste.
- `SUPABASE_RLS_TESTS.sql` — OK (1 reserva/perfil próprio; 0 vazamentos).
- SQL exportado pelo app — importado com sucesso em banco limpo; 303 reservas, 150 chefs, 25 empresas, 40 eventos, 3 pedidos e 8 itens; integridade e financeiro OK.

Ainda não executado em PostgreSQL 14/15/16, Supabase Cloud ou banco remoto. O container foi destruído após a validação.

## Dispositivos

- Web: Chrome/Playwright, desktop 1280×820, tablet e mobile viewport.
- iOS: evidência da V3.5 preservada; V4 não recapturada.
- Android: Emulator/ADB indisponível; não executado.
