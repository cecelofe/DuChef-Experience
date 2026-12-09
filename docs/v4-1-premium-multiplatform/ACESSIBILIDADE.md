# Acessibilidade

## Implementado

- Labels em botões, cards, filtros, tabs, localização, favoritos e contratação.
- Alvos de toque principais ≥ 44 pt; botões ≥ 52 pt.
- Safe areas e Dynamic Island respeitadas no iOS; tab bar nativa reduz impacto.
- Dynamic Type: textos nativos escaláveis; evitar fontes fixas em conteúdo crítico.
- VoiceOver: NativeTabs expõe labels; cards têm labels com nome, especialidade e preço.
- Reduce Transparency: `isReduceTransparencyEnabled` desativa `GlassView` e usa superfície sólida.
- Reduce Motion: transições nativas e nenhuma animação decorativa bloqueante.
- Contraste: texto branco somente sobre gradiente escuro; dourado sobre off-white com peso.
- Teclado: sheets e busca usam controles nativos; conteúdo inferior pode rolar.
- Fallback de imagem com label.
- Web: foco nativo em Pressable, navegação por Tab; sem overflow horizontal.

## Pendente / a validar

- VoiceOver completo em todas as seis telas no iPhone.
- Dynamic Type nos tamanhos máximos (AX5) e truncamento de botões.
- TalkBack no Android (ambiente indisponível).
- Navegação por teclado Web com foco visível customizado.
- Zoom 200% no Safari.
- Contraste medido com ferramenta WCAG (não apenas inspeção visual).

## Critério

Nenhuma transparência ou animação foi usada para reduzir rolagem necessária. O vidro não é aplicado em conteúdo de leitura.
