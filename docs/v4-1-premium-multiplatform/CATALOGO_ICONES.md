# Catálogo de ícones

## Navegação

| Contexto | iOS (SF Symbols) | Android (Material) | Web (Ionicons) |
|---|---|---|---|
| Início | `house` / `house.fill` | `home-filled` | `home` / `home-outline` |
| Explorar | `magnifyingglass` | `search` | `search` / `search-outline` |
| Pedidos | `bag` / `bag.fill` | `receipt-long` | `bag` / `bag-outline` |
| Chat | `bubble.left` / `bubble.left.fill` | `chat-bubble` | `chatbubble` / `chatbubble-outline` |
| Perfil | `person.crop.circle` / `.fill` | `person` | `person` / `person-outline` |

## Gastronomia

O catálogo semântico existente (`GastronomyIcon.tsx`) é reutilizado em cards e categorias:
Chef, Churrasqueiro, Cozinheiro, Confeitaria, Buffet, Pizzaiolo, Sushi, Bartender, Garçom, Auxiliar, Marmitas, Refeições, Eventos, Experiências.

## Ações

- Busca: `search`.
- Filtros: `options-outline` / Material tune.
- Favorito: coração preenchido/outline.
- Sacola: `bag-handle-outline`.
- Localização: `location` / `location-outline`.
- Ações operacionais: rota, PIN, retirada, ocorrência (herdadas dos fluxos existentes).
- Admin: KPIs financeiros, verificação, suporte, disputas e operações.

## Regras

- Não usar emojis improvisados.
- Não misturar SF Symbols e Material no mesmo layout nativo.
- Badges só com contagem real.
- Todo ícone interativo tem label acessível.
