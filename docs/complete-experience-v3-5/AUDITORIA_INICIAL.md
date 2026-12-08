# Auditoria Inicial — DuChef V3.5

## Estado encontrado em 2026-12-08

- `~/Downloads/DuChef-V3`: worktree limpa, branch `feature/duchef-v3-smart-marketplace-360`, commit `4ca8dc220c7fead83d33e3e1ec87327f4f0092c8`, sincronizada com `origin`.
- `~/Downloads/DuChef-V2`: worktree preservada em `f64ae5b` (V2.2).
- Tag `duchef-v2.2-demo-certified` preservada; tags `backup/v1-2026-12-01` e `backup/v2-2026-12-01` presentes.
- Backup `DuChef-V3-smart-marketplace-360-2026-12-01.zip`: SHA-256 `91746fc345d4c34872886609545885131f6c903160ba81e99da6ce37906d52e5`, verificado com `shasum -c`.
- PR #3 aberto no GitHub (`feature/duchef-v3-smart-marketplace-360`); PR #2 aberto; PR #1 mergeado. Nenhum merge automático executado.
- Processo Expo ativo na V3 em `:8081`; não foi interrompido. A V3.5 usa portas próprias (8081/8090/8091).
- Baseline: typecheck e lint limpos; 19 testes de domínio e 9 E2E aprovados.

## Inventário de telas (antes)

Rotas Expo Router: `/` (entrada), `/onboarding`, `/client` (5 tabs), `/pro` (5 tabs), `/admin`, `/find-chef`, `/chef/[id]`, `/experience/[id]`, `/booking/new`, `/booking/[id]`, `/chat/[id]`, `/live/[bookingId]`, `/help`.

## Inventário de componentes e serviços

- UI: `BrandMark`, `CleanChefCard`, `CleanPrimitives` (Button, Chip, Input, StatusPill, EmptyState, Skeleton, Toast), `LiveMapView`.
- Domínio: `bookingRules`, `pricing` (centavos inteiros), `domainStore`, `domainStoreV3`, `modalities`, `recurrence`, `safetyAndDelivery`, `privacyAndAudit`, `aiEngine`.
- Live: `liveSession`, `geo`, `locationAdapter`, `realtimeTransport` + relay local `server/duchef-live-relay.mjs`.
- Persistência: `DuChefContext` + AsyncStorage (`@duchef_v3_marketplace_360`, legado `@duchef_v2_2_certified`).
- Dados: 30 chefs, 60 pratos, 20 experiências, 52 avaliações, 21 reservas, 12 propostas, 15 conversas, 15 categorias.

## Achados que motivaram a V3.5

1. Layout essencialmente mobile: tabs inferiores mesmo no desktop; conteúdo limitado a ~980 px.
2. Home sem pedidos ativos, ofertas, sacola ou reentrada de contratação.
3. Explorar sem ordenação, cidade, capacidade e restrições alimentares; todos os cards renderizados de uma vez.
4. Perfil do chef em rolagem única extensa, sem abas internas.
5. Checkout em coluna única, sem resumo lateral no desktop.
6. Ausência de Central de Demonstração, sacola, DuChef Agora, Eventos/Equipes, Família e Benefícios.
7. DuChef Live: coordenadas ilustrativas podiam aparecer como GPS real; relay fixo em `127.0.0.1:8091`; token único para leitura/escrita; sessão podia ser sobrescrita; retenção não aplicada no app.
8. Painel admin com 22 módulos em lista única, sem grupos.
9. Base demonstrativa abaixo das metas de volume; dados repetidos e sem geração determinística declarada.
10. Sem contratos de provider para substituir a camada demo.

## Ações de preservação

- Worktree independente `~/Downloads/DuChef-V3.5` criada a partir de `4ca8dc2`.
- Nenhum `reset`, `checkout` destrutivo ou descarte de alterações.
- V1/V2/V2.2/V3 e PRs #2/#3 intocados.
- Nenhuma configuração global de agentes alterada.
