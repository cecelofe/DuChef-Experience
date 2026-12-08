# Matriz de Responsividade — V3.5

## Comportamento por plataforma

| Área | Celular | Tablet | Desktop |
|---|---|---|---|
| Navegação Cliente/Pro | tabs inferiores (5 itens) | tabs inferiores | tabs laterais (224 px) |
| Home | coluna única, carrosséis | grade 2 colunas | grade 3–4 colunas |
| Explorar | filtros em modal | filtros em modal | rail de filtros fixo (286 px) + grade 3 |
| Perfil do chef | abas internas + barra fixa | idem, largura 980 | idem, métricas em linha |
| Checkout | coluna única + footer | coluna única | 2 colunas com resumo lateral 320 px |
| Modo cozinha | etapas + painel empilhados | 2 colunas | 2 colunas (aside 340 px) |
| Admin | chips de módulos + busca | chips + tabelas | sidebar agrupada + conteúdo 1040 px |
| Demo Center | cards 1 coluna | 1–2 colunas | 3 colunas |
| Sacola | resumo abaixo dos itens | idem | resumo lateral |

## Viewports validados automaticamente

`e2e/duchef-v35.spec.ts` verifica ausência de overflow horizontal (`scrollWidth <= innerWidth + 1`) nas rotas `/`, `/client`, `/client/explore`, `/chef/chef-1`, `/booking/new`, `/admin`, `/demo-center`, `/cart`, `/events`, `/pro` e `/kitchen`.

Larguras cobertas: 320×568, 360×800, 375×667, 390×844, 393×852, 412×915, 430×932, 768×1024, 820×1180, 1024×768, 1280×720, 1366×768, 1440×900, 1920×1080.

Resultado final: **0 falhas de overflow horizontal**.

## Outros modos verificados

- **Orientação horizontal**: viewport 844×390 incluído na matriz; navegação lateral ativada por largura.
- **Modo escuro**: paleta escura usada por todos os componentes; toggle na entrada e no admin.
- **Safe areas**: `ScreenScroll` aplica `insets.top` e `insets.bottom`; tabs calculam padding inferior por plataforma.
- **Teclado**: `keyboardShouldPersistTaps="handled"` no container padrão; chat usa comportamento existente da V2.2.
- **Zoom do navegador e fontes ampliadas**: o layout usa flex/wrap e largura máxima; não há texto com tamanho fixo em canvas. Verificação manual recomendada em 125% e 150%.
- **Navegação por teclado**: todos os botões usam `accessibilityRole="button"`; foco nativo do navegador é preservado.

## Limitações

- Não foram executados aparelhos físicos nesta rodada; simuladores/emuladores dependem dos toolchains locais.
- Vídeos demonstrativos cobrem apenas o fluxo web; ver `evidencias/`.
