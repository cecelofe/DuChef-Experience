# Relatório de Testes — V3.5

Data: 2026-12-08 · Worktree: `~/Downloads/DuChef-V3.5`

## Resultados

| Verificação | Comando | Resultado |
|---|---|---|
| Tipagem | `npm run typecheck` | ✅ 0 erros |
| Lint | `npm run lint` | ✅ 0 erros |
| Domínio | `npm test` | ✅ 22/22 |
| Export web | `npx expo export --platform web` | ✅ dist gerado |
| E2E | `npx playwright test` | ✅ 14/14 (uma repetição isolada do recomendador 3/3 após flake de rede externo) |
| Responsividade | E2E `V3.5 Responsividade` | ✅ 15 viewports × 11 rotas, 0 overflow |
| Bundles nativos | `npx expo export --platform all --output-dir dist-native` | ✅ web + ios + android (Hermes) |
| Relay SSE | teste HTTP local em `:8098` | ✅ 200/201/409/403/200/400/200 |

## Testes de domínio (22)

Os 19 testes certificados da V3 foram preservados e passaram com o dataset ampliado:
dataset, datas relativas, centavos, cupons, duplicidade/conflito, IA, transições, persistência/migração, proposta negociada, revalidação, janela de agenda, bloqueio de preparo, idempotência, validação de horários/convidados, consistência contábil, modalidades/entrega, DuChef Live, segurança presencial, recorrências/food safety/RBAC/LGPD/IA.

Novos testes V3.5:
1. Dataset sintético ampliado e íntegro (150 chefs, 540 pratos, 802 avaliações, 301 reservas, 150 propostas, 100 conversas, 50 cupons, 108 repasses, 50 chamados, 25 disputas, 40 recorrências; IDs únicos; sem sobreposição ativa; repasses reconciliados).
2. Live: validação de coordenadas, GPS real sem posição ilustrativa, bloqueio de avanço demo em sessão real, scrub por retenção.
3. Providers: modo demo padrão, pagamento idempotente, estorno, IA e dados; relay desligado sem env.

## Testes E2E (14)

Existentes preservados (9): entrada/persistência, recomendador, contratação com aceite/pagamento/cancelamento, navegação Cliente/Pro/Admin, fallback de imagens, trava alimentar/janela de serviço, entrega + Live + PIN + gorjeta, despesa extra/ajuda/LGPD, Admin 22 módulos/RBAC.

Novos (5):
1. Demo Center inicia cenários e troca perfil.
2. Sacola: prato → revisão → pagamento simulado → código.
3. DuChef Agora: solicitação → aguardando → aceite.
4. Chef fixo: recorrência validada com código REC.
5. Responsividade: sem overflow horizontal em 320×568, 360×800, 375×667, 390×844, 393×852, 412×915, 430×932, 768×1024, 820×1180, 1024×768, 1280×720, 1366×768, 1440×900, 1920×1080 e paisagem 844×390.

## Evidências

- `evidencias/01-home-desktop.png` … `16-home-320.png` (16 capturas).
- `evidencias/videos/duchef-v35-demo.mp4` (fluxo entrada → cliente → explorar → Demo Center → perfil).
- Traces Playwright em `test-results/` quando há falha (não versionados).

## Validação nativa

- Simulador iOS 27.2 disponível na máquina; **não** foi executada validação visual nativa nesta rodada.
- Android Emulator/ADB não estão instalados no ambiente.
- Bundles nativos validados por `npx expo export --platform all --output-dir dist-native` (iOS e Android em Hermes).
- Nenhuma alegação de teste em aparelho físico é feita.
- Observação de flake: uma execução completa recebeu 6 erros `ERR_NETWORK_CHANGED` de imagens Unsplash no teste 2; o mesmo teste passou 3/3 isoladamente e a execução final completa foi repetida.

## Limitações

- Testes E2E rodam sobre o export web (SPA), não sobre build nativo.
- Não há testes de carga, concorrência real de rede ou banco de dados.
- Acessibilidade foi validada por papéis/labels e inspeção; não há auditoria WCAG completa.
