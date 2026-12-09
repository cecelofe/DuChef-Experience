# Design System premium DuChef

## Identidade

- **Verde floresta** `#1E4D3A` (claro) / `#8BD6AE` (escuro) para ações e estados.
- **Branco quente** `#FFFDF8` e off-white `#F7F4EE` como base.
- **Grafite** `#111713` para texto, com cinza verde para hierarquia secundária.
- **Dourado discreto** `#B5814C` para curadoria, destaque e detalhes.
- Superfícies sem excesso de contorno; sombra suave e raio amplo.

## Tipografia

| Plataforma | Família | Estratégia |
|---|---|---|
| iOS | SF Pro do sistema | `fontFamily` nativa + pesos do sistema |
| Android | Roboto/sans-serif do sistema | pesos nativos Material 3 |
| Web | Plus Jakarta Sans carregada pelo app | escala e tracking consistentes |

Escala: display 34, h1 28, h2 22, h3 17, body 15,5, subhead 13,5, caption 12, kicker 11 com tracking.

## Espaçamento e forma

- Gutter 20 mobile, 32 tablet, 48 desktop.
- Seções 28, cards 14, raio 12/16/22/28/32.
- Alvos de toque mínimos de 44 pt.
- Fotos em proporção editorial, com gradiente de leitura e fallback.

## Componentes

`PremiumScreen`, `PremiumHeader`, `PremiumIconButton`, `PremiumButton`, `PremiumSearch`, `PremiumSectionHeader`, `PremiumCategoryRail`, `PremiumChefCard`, `PremiumExperienceCard`, `PremiumActiveOrder`, `PremiumSheet`, `PremiumPill`, `PremiumAvatar`, `PremiumGlass`, `PremiumGlassGroup`, `WebClientTabBar`, `PremiumAdminDashboard`.

## Estados

- Hover/focus Web via Pressable e foco nativo.
- Toque nativo com haptics em ações principais.
- Empty state com ícone, explicação e ação.
- Imagens com fallback; manifesto/checksum preservados.
- Tema claro/escuro derivado do `useDuChef`.
- Reduce Transparency: vidro cai para superfície sólida.
- Dynamic Type: textos nativos escaláveis; testar tamanhos ampliados.

## Regras

- Não usar vidro em conteúdo de leitura; apenas navegação/toolbars/controles.
- Não desenhar três apps independentes: dados/regras vêm dos mesmos contextos.
- Não substituir motores financeiros/booking por lógica visual.
- Não mostrar todos os módulos na Home; descoberta fica em Explorar/Perfil.
