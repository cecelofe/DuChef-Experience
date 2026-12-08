# Design System — DuChef V3.5

## Princípios

1. Identidade DuChef preservada: verde `#166534` (claro) / `#22C55E` (escuro), fundos claros, tipografia Plus Jakarta Sans.
2. Mobile-first com adaptação estrutural real (não alongamento de layout).
3. Um único token para cada decisão visual; nenhum valor fixo duplicado em telas.
4. Estados vazios, erro, skeleton, status e ações sempre presentes.
5. Conteúdo legível: mínimo de 44 px para alvos de toque e textos ≥ 12,5 px.

## Tokens

Arquivo: `src/theme/tokens.ts`

- **Cores**: `lightPalette`/`darkPalette` com background, surface, border, texto, primary, success, warning, danger e info (cada um com variante soft).
- **Tipografia**: `Typography.display/h1/h2/h3/body/bodySmall/caption/overline`.
- **Espaçamento**: `Spacing.xs…huge`.
- **Breakpoints**: `0, 480, 768, 1024, 1280, 1536`.
- **Layout**: `maxContent 1240`, `maxNarrow 760`, gutters 16/24/32, sidebar 224, min touch 44.
- **Raios**: 8/12/16/20/26/pill.
- **Sombras**: subtle e elevated.

## Responsividade central

Arquivo: `src/hooks/useResponsive.ts`

| Tier | Largura | Navegação | Grid de profissionais | Categorias | Stats |
|---|---|---|---|---|---|
| phone | <768 | tabs inferiores | 1 | 3 (scroll) | 2 |
| tablet | 768–1023 | tabs inferiores | 2 | 4 | 2 |
| desktop | 1024–1279 | tabs laterais | 3 | 6 | 4 |
| wide | ≥1280 | tabs laterais | 4 | 8 | 4 |

## Componentes

- `ScreenScroll`: página com safe area, gutter e largura máxima.
- `PageHeader`: kicker, título, subtítulo, voltar, ação e ícone semântico.
- `ResponsiveGrid`: grade com gap seguro (percentual + padding interno).
- `SectionCard`, `StatTile`, `TwoColumn`, `DemoBadge`.
- `CleanPrimitives`: Button, Chip, InputField, StatusPill, EmptyState, SkeletonCard, ErrorBanner, Divider, ToastBanner.
- `LiveMapView`: mapa ilustrativo, estados de conexão, GPS pendente e retenção.
- `SemanticIcon`: catálogo gastronômico (SVG próprio + Ionicons).

## Regras de uso

- Telas novas devem usar `ScreenScroll` e `PageHeader`; não criar `ScrollView` com padding manual.
- Nunca usar `width` fixo para cards em grades; usar `ResponsiveGrid`.
- Usar `TwoColumn` para resumo lateral (checkout, cozinha).
- Não usar emojis como ícones de interface.
- Textos de status vêm de `BOOKING_STATUS_META`, nunca duplicados.
- Valores monetários sempre via `formatCentsBRL` ou `formatBRL` sobre centavos.

## Modo escuro

Todos os componentes leem `useDuChef().palette`; não há cor hardcoded em telas, exceto overlays brancos de botões sobre fotografias (documentado).
