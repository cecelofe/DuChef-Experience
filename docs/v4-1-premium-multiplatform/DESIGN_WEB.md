# Design Web — Premium Marketplace

## Desktop

- `app/client/_layout.web.tsx` usa uma tab bar própria (`WebClientTabBar`) com sidebar de 224 px, marca, navegação e perfil demo.
- Conteúdo central com largura máxima de 1320 px.
- Home em grid editorial: hero compacto, categorias, pedido ativo, chefs em 3 colunas, experiências.
- Explorar: resultados em 3 colunas, filtros rápidos visíveis e sheet de filtros; mapa ilustrativo.
- Perfil: hero full-width e conteúdo central; CTA fixo com duas ações.
- Admin: sidebar existente, dashboard premium com 4 KPIs, gráfico de 6 meses e resumo/pendências.
- Hover/pressed via Pressable; foco nativo de teclado nos controles interativos.

## Web Mobile

- Tab bar inferior compacta, 66 px; layout de uma coluna.
- Home, Explore e Chef mantêm safe areas e conteúdo com padding inferior.
- Filtros avançados em sheet; filtros rápidos acessíveis na tela.
- Sem overflow horizontal na matriz de 320–1920 px.
- Nenhum componente nativo exclusivo é usado sem fallback Web.

## O que não foi alterado

- Regras de booking, financeiro, cupons, permissões e persistência.
- Rotas e deep links.
- Admin modules e SQL.
- E2E certificados.

## Limitações

- Regressão executada em Chromium headless; Safari, Firefox e Edge não foram executados nesta rodada.
- A aprovação estética Web é do proprietário.
