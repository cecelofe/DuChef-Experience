# Design iOS — Apple Native Experience

## Navegação

- `app/client/_layout.ios.tsx` usa **NativeTabs** de `expo-router/native-tabs`.
- Abas: Início, Explorar, Pedidos, Chat e Perfil, com SF Symbols e badge real.
- `minimizeBehavior="onScrollDown"` em iOS 26 para a tab bar recolher ao rolar.
- Native Stack, swipe back e deep links preservados pelas rotas existentes.

## Liquid Glass

- `expo-glass-effect` `GlassView`/`GlassContainer` em controles flutuantes e barra inferior.
- Verificação em runtime de `isGlassEffectAPIAvailable()` e `isLiquidGlassAvailable()`.
- `AccessibilityInfo.isReduceTransparencyEnabled()` força fallback sólido.
- Fallback em versões anteriores: superfície sólida com sombra, sem fingir vidro.
- Vidro aplicado em: botões de topo do perfil, barra de ação de contratação, tab bar nativa.
- Não aplicado em textos, cards de conteúdo, tabelas ou listas.

## Telas

- **Entrada**: hero editorial, marca e três acessos; luz e sombra com contraste.
- **Home**: localização, notificações/sacola, busca, destaque, categorias, pedido ativo, chefs e experiências.
- **Explorar**: busca, sugestões, filtros rápidos, sheet de filtros, lista e mapa ilustrativo.
- **Perfil**: hero fotográfico, facts, tabs nativas de conteúdo, menu/pratos, CTA fixed com vidro.
- **Admin**: dashboard premium com KPIs, gráfico e pendências; shell Admin preservado.

## Acessibilidade

- Dynamic Type nativo habilitado; evitar truncamento crítico.
- VoiceOver: labels em botões, cards, tabs, filtros e ações de contratação.
- Alvos de 44 pt; safe areas e Dynamic Island respeitadas.
- Reduce Motion: transições nativas; sem animações decorativas obrigatórias.
- Contraste: texto branco apenas sobre gradiente escuro.
- Teclado nativo em sheets e formulários.

## Limitações

- O layout nativo foi executado em iPhone 18 Pro (iOS 27.2) com Expo Go 58.0.7.
- iPad nativo foi bloqueado pela confirmação de abertura de esquema do iOS; a evidência de tablet é Web.
- Liquid Glass em versões anteriores e Reduce Transparency usa fallback sólido.
