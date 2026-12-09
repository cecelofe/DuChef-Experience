# Relatório de Testes — V3.5

Data: 2026-12-08 · Worktree: `~/Downloads/DuChef-V3.5-QA` (Quality Gate sobre a V3.5 certificada)

## Resultados

| Verificação | Comando | Resultado |
|---|---|---|
| Tipagem | `npm run typecheck` | ✅ 0 erros |
| Lint | `npm run lint` | ✅ 0 erros |
| Domínio | `npm test` | ✅ 22/22 |
| Export web | `npx expo export --platform web` | ✅ dist gerado |
| E2E | `npx playwright test` | ✅ 26/26 (14 certificados + 12 do Quality Gate) |
| Responsividade | E2E `V3.5 Responsividade` | ✅ 15 viewports × 11 rotas, 0 overflow |
| Rotas completas | E2E `quality-gate-routes` | ✅ 30 rotas × desktop/tablet/mobile = 90, 0 overflow |
| Demo Center | E2E `quality-gate-scenarios` | ✅ 42/42 cenários |
| Dados | `scripts/quality-gate/audit-dataset.ts` | ✅ 57/57 checagens, 0 erros |
| Bundles nativos | `npx expo export --platform all --output-dir dist-native` | ✅ web + ios + android (Hermes) |
| iOS visual | Simulador 27.2 + Expo Go 58.0.7 | ✅ entrada, Home, Demo Center, Sacola, Modo Cozinha |
| Relay SSE | teste HTTP local em `:8098` | ✅ 200/201/409/403/200/400/200 |

## Testes de domínio (22)

Os 19 testes certificados da V3 foram preservados e passaram com o dataset ampliado:
dataset, datas relativas, centavos, cupons, duplicidade/conflito, IA, transições, persistência/migração, proposta negociada, revalidação, janela de agenda, bloqueio de preparo, idempotência, validação de horários/convidados, consistência contábil, modalidades/entrega, DuChef Live, segurança presencial, recorrências/food safety/RBAC/LGPD/IA.

Novos testes V3.5:
1. Dataset sintético ampliado e íntegro (150 chefs, 540 pratos, 802 avaliações, 303 reservas, 150 propostas, 100 conversas, 50 cupons, 108 repasses, 50 chamados, 25 disputas, 40 recorrências; IDs únicos; sem sobreposição ativa; repasses reconciliados).
2. Live: validação de coordenadas, GPS real sem posição ilustrativa, bloqueio de avanço demo em sessão real, scrub por retenção.
3. Providers: modo demo padrão, pagamento idempotente, estorno, IA e dados; relay desligado sem env.

## Testes E2E (26)

Existentes preservados (14): entrada/persistência, recomendador, contratação com aceite/pagamento/cancelamento, navegação Cliente/Pro/Admin, fallback de imagens, trava alimentar/janela de serviço, entrega + Live + PIN + gorjeta, despesa extra/ajuda/LGPD, Admin 22 módulos/RBAC, Demo Center, Sacola, Agora, Chef fixo e responsividade.

Quality Gate (12):
1. Rotas completas: 30 telas × 3 viewports, sem overflow e sem erros de aplicação.
2. Todos os 42 cenários do Demo Center abertos individualmente.
3–10. Segregação cliente/pro, bloqueio de chat/reserva de terceiros, ajuda/família/benefícios, pontos, Live (2 reservas), eventos, cozinha, 22 módulos admin.
11. Filtros de preço/restrição, ordenação e mapa.
12. Admin 22 módulos sem erro (incluído na contagem).

Responsividade: 320×568, 360×800, 375×667, 390×844, 393×852, 412×915, 430×932, 768×1024, 820×1180, 1024×768, 1280×720, 1366×768, 1440×900, 1920×1080 e paisagem 844×390.

## Evidências

- `evidencias/01-home-desktop.png` … `16-home-320.png` (16 capturas).
- `evidencias/videos/duchef-v35-demo.mp4`.
- `quality-gate/screenshots/{desktop,tablet,mobile}` (90 capturas), contact sheets e JSONs.
- `quality-gate/native/ios-*.png` (5 telas no Simulador iOS; `ios-01` é o splash de carregamento).
- Traces Playwright em `test-results/` quando há falha (não versionados).

## Validação nativa

- **iOS:** Simulador 27.2 + Expo Go 58.0.7; app abriu via `exp://127.0.0.1:8083` e deep links; capturas de entrada, Home, Demo Center, Sacola e Modo Cozinha. O overlay azul de engrenagem é o menu do Expo Go, não parte do app.
- **Android:** Emulator/ADB não instalados; bundles Hermes gerados, sem validação visual.
- **Aparelhos físicos:** nenhum conectado; nenhuma alegação de teste físico.
- Bundles nativos validados por `npx expo export --platform all --output-dir dist-native`.
- Observação de flake: uma execução recebeu erros `ERR_NETWORK_CHANGED` de imagens Unsplash no teste 2; o teste passou isoladamente e a suíte final foi repetida.

## Limitações

- Testes E2E rodam sobre o export web (SPA), não sobre build nativo.
- Não há testes de carga, concorrência real de rede ou banco de dados.
- Acessibilidade foi validada por papéis/labels e inspeção; não há auditoria WCAG completa.
