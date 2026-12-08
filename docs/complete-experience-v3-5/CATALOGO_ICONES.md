# Catálogo de Ícones — DuChef V3.5

Arquivo central: `src/components/ui/GastronomyIcon.tsx`.
Todos os ícones usam o mesmo tamanho, cor de traço e alinhamento; os SVGs originais têm viewBox 24×24, traço arredondado e espessura padrão 1,8.

## SVGs originais DuChef

| Chave | Uso |
|---|---|
| `chef` / `chef_home` | Chef particular, categoria principal |
| `churrasqueiro` | Churrasco, parrilla, brasa |
| `cozinheiro` | Cozinha residencial, panela |
| `confeitaria` | Bolos, pâtisserie |
| `pizzaiolo` | Pizza, cozinha italiana |
| `sushi` | Culinária japonesa |
| `bartender` | Drinks e coquetéis |
| `garcom` | Equipe de serviço, buffet |
| `marmitas` | Refeições da semana, lunchbox |

## Mapeamentos Ionicons (semânticos)

`auxiliar`, `refeicoes`, `delivery`, `retirada`, `eventos`, `casamentos`, `festas`, `empresas`, `familia`, `ingredientes`, `compras`, `estoque`, `equipamentos`, `seguranca_alimentar`, `agenda`, `pedidos`, `carteira`, `pagamentos`, `localizacao`, `rastreamento`, `avaliacoes`, `suporte`, `ia`, `receitas`, `crm`, `cozinha`, `voz`, `geladeira`, `camera`, `pdf`, `qr`, `clube`, `fidelidade`, `indicacao`, `gift`, `sair`, `configuracoes`.

## Categorias → ícone

O mapa `CATEGORY_SEMANTIC_ICONS` cobre as 36 categorias, incluindo:
chef-em-casa → chef_home; churrasqueiro → churrasqueiro; festas-e-eventos → eventos; jantar-romantico → casamentos; refeicoes-da-semana → marmitas; confeitaria → confeitaria; gastronomia-italiana → pizzaiolo; gastronomia-japonesa → sushi; gastronomia-brasileira → cozinheiro; alimentacao-saudavel/plant-based → ingredientes; bebidas-e-drinks → bartender; equipes-e-garcons → garcom; eventos-corporativos → empresas; chef-fixo → familia.

## Regras

- Não usar emojis como ícone de interface.
- Não importar `Ionicons` diretamente em novas telas de marketplace; usar `SemanticIcon`.
- Ao criar um novo conceito, adicionar a chave ao catálogo e ao mapa de categorias.
- Ícones de status e navegação do sistema (setas, fechar, busca) continuam em Ionicons.
