# Design para tablets e iPad

## Estratégia

O layout responde à **largura efetiva**, não ao modelo:
- `< 480 px`: telefone compacto.
- `480–767 px`: telefone grande.
- `768–979 px`: tablet retrato, tab bar inferior, grids de 2 colunas.
- `980–1179 px`: tablet paisagem, sidebar Web e grids de 2–3 colunas.
- `>= 1180 px`: desktop, sidebar e 3 colunas.

## Web tablet

Capturado em 834×1194:
- Home em 2 colunas de chefs, hero proporcional, categorias visíveis.
- Tab bar inferior e conteúdo sem overflow.
- Explorar em 2 colunas com sheet de filtros.

## iPad nativo

- O Expo Go foi instalado no iPad Pro 11" do simulador.
- O iOS exibiu a confirmação “Abrir com Expo Go?” ao abrir o deep link; a automação de toque não está disponível neste ambiente.
- Nenhuma captura nativa iPad é apresentada como aprovada.
- Bloqueador registrado; não declaramos iPad nativo validado.

## Pendências

1. Executar em iPad real/simulador com interação manual.
2. Validar multitarefa, rotação, teclado e Stage Manager quando aplicável.
3. Ajustar split view/master-detail após aprovação do checkpoint.
