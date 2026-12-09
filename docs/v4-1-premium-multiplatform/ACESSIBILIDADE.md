# Acessibilidade

## Implementado

- Labels em botões, cards, filtros, tabs, localização, favoritos e contratação.
- Alvos de toque principais ≥ 44 pt; botões ≥ 52 pt.
- Safe areas e Dynamic Island respeitadas no iOS; tab bar nativa reduz impacto.
- Dynamic Type: textos nativos escaláveis; evitar fontes fixas em conteúdo crítico.
- VoiceOver: NativeTabs expõe labels; cards têm labels com nome, especialidade e preço.
- Reduce Transparency: `isReduceTransparencyEnabled` desativa `GlassView` e usa superfície sólida.
- Reduce Motion: transições nativas e nenhuma animação decorativa bloqueante.
- Contraste: texto branco somente sobre gradiente escuro; dourado claro ajustado para **5,35:1** sobre off-white; texto principal 16,55:1; verde 8,78:1; labels secundários 5,23:1.
- Teclado: sheets e busca usam controles nativos; conteúdo inferior pode rolar.
- Fallback de imagem com label.
- Web: foco nativo em Pressable, navegação por Tab; sem overflow horizontal.
- Dynamic Type iOS testado em `accessibility-large`; títulos e labels críticos têm limites de escala para evitar truncamento.
- Alto contraste iOS ativado e capturado.
- TalkBack Android ativado e foco acessível capturado.
- Fonte Android 1,3× capturada sem overflow.

## Pendente / a validar

- VoiceOver completo em todas as seis telas no iPhone (não automatizado nesta rodada).
- Dynamic Type nos tamanhos máximos (AX5) e truncamento de botões.
- TalkBack: foco verificado, varredura completa por gestos pendente.
- Navegação por teclado Web com foco visível customizado.
- Zoom 200% no Safari.
- Contraste medido com ferramenta WCAG (não apenas inspeção visual).

## Critério

Nenhuma transparência ou animação foi usada para reduzir rolagem necessária. O vidro não é aplicado em conteúdo de leitura.
