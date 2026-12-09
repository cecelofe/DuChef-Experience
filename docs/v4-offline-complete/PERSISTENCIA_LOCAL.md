# Persistência local tipada V4

## Chave e migração

- Chave AsyncStorage: `@duchef_v4_offline_demo`.
- Versão do store: `4`.
- `migrateStore` preenche coleções ausentes sem apagar dados existentes.
- `resetV4Data` remove **somente** a chave V4. O reset do Admin também chama `resetDemoData()` do DuChefContext.
- A hidratação aguarda leitura do AsyncStorage antes de renderizar dados persistidos.

## Estrutura

`DemoStoreState` (`src/types/v4.ts`) contém:

- `families`: perfis familiares e membros.
- `companies`, `companyUsers`, `costCenters`.
- `events`, `teams`, `teamRoles`.
- `campaigns`.
- `giftCards`, `giftCardHistory`, `loyalty`, `loyaltyEntries`.
- `inventory`, `recipes`.
- `cartOrders`.
- `ticketMessages`.
- `couriers`, `deliveryAssignments`.
- `exports`, `settingsVersions`, `adminActions`.
- `updatedAt`, `version`.

Todas as entidades têm `id` estável e timestamps ISO. Dinheiro permanece em centavos.

## Ações do provider

`DemoDataContext` expõe ações tipadas para:

- família: adicionar/remover/editar membro;
- empresas: criar/editar/alternar status;
- eventos: criar, editar, mudar status; equipes: criar/status;
- campanhas: criar/editar/status;
- vales: emitir/resgatar; fidelidade: crédito/resgate;
- estoque: adicionar/ajustar; receitas: adicionar;
- sacola: adicionar pedido/avançar status;
- chamados: adicionar mensagem;
- entregadores: cadastrar/status/atribuir/avançar assignment;
- exportações, versões de settings e auditoria.

## Onde é usado

| Tela | Dados persistidos |
|---|---|
| Home do cliente | Campanha ativa |
| Família | Membros e titular protegido |
| Benefícios | Vales, fidelidade, extrato e resgates |
| Sacola | Snapshot do pedido no checkout |
| Reservas do cliente | Aba “Sacola (n)” |
| Eventos | Evento + equipe + código |
| Entregador | Perfil, status, fila, PIN e ganhos |
| Estoque Pro | Itens, ajustes e fichas técnicas |
| Admin | Empresas, pedidos, entregadores, eventos, campanhas, suporte, migração |

## Segurança e limites

- AsyncStorage não é criptografado; não armazenar dados pessoais reais, documentos ou credenciais.
- O store demo não é fonte de verdade financeira de produção.
- Em produção, o backend/PostgreSQL/RLS assume a persistência; o store local vira cache/otimismo com sincronização.
- Dados sintéticos são identificáveis e resetáveis; nenhuma migração de dados reais é executada.
