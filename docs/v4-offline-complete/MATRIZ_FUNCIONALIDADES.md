# Matriz de funcionalidades — V4

Legenda: **D** = demonstrativo funcional; **L** = persistência local; **P** = pendente para produção.

| Domínio | Cliente | Pro | Admin | Entregador | Persistência | Situação |
|---|---|---|---|---|---|---|
| Descoberta e busca | Home, filtros, mapa | — | Catálogo | — | Dados sintéticos | D |
| Chef e experiência | Perfil, menu, contratação | Serviços | Profissionais | — | Seed + estado | D |
| Reserva presencial | Criar, acompanhar, Live | Agenda, aceite, preparo | Reservas | — | DuChefContext | D |
| Entrega de refeição | Sacola, acompanhamento | Preparo/embalagem | Pedidos, Entregas | Fila, rota, PIN | DuChef + DemoData | D/L |
| Sacola | Checkout | — | Pedidos | — | `cartOrders` | D/L |
| Propostas | Receber/aceitar | Criar/negociar | Pedidos | — | DuChefContext | D |
| Eventos | Criar evento | Proposta/equipe | Eventos & Equipes | — | `events`, `teams` | D/L |
| Empresas | Empresas/filiais | Atendimento | Empresas, centros de custo | — | `companies` | D/L |
| Família | Membros, planos | Chef fixo | — | — | `families` | D/L |
| Benefícios | Vales, fidelidade, pontos | — | Cupons | — | `giftCards`, `loyalty` | D/L |
| Pagamentos | Simulados | Carteira | Financeiro, repasses | Ganhos demo | DuChefContext | D |
| Comissões/taxas | — | Extrato | Regras, versões | — | Plataforma | D |
| Chat | Conversas próprias | Conversas do chef | Suporte | — | DuChefContext | D |
| Suporte | FAQ, tickets | FAQ | Tickets/thread | — | `ticketMessages` | D/L |
| Avaliações | Ver, avaliar concluída | Ver | Moderação | — | Seed | D |
| Live | Tracking seguro | Transmissão demo | Live Operacional | — | Serviço Live | D |
| Estoque | — | Itens, lotes, compras | — | — | `inventory` | D/L |
| Receitas | — | Fichas técnicas | — | — | `recipes` | D/L |
| Marketing | Banner na Home | — | Campanhas | — | `campaigns` | D/L |
| Configurações | Preferências | Perfil | Versões de settings | — | `settingsVersions` | D/L |
| Auditoria | — | — | Ações admin | — | `adminActions` | D/L |
| Migração | — | — | Export JSON/CSV/SQL | — | Histórico local | D/L |
| SQL/PostgreSQL | — | — | Fora do app | — | `database/` | P (não executado) |
| Dados reais | — | — | — | — | — | P |
| Pagamentos reais | — | — | — | — | — | P |
| APIs externas | — | — | — | — | — | P |

## Regras de integridade

- IDs estáveis por entidade; UUID determinístico na exportação.
- Dinheiro em centavos inteiros.
- Reservas não podem sobrepor a janela do mesmo chef.
- Preparo/execução exige pagamento simulado.
- Review visível exige reserva concluída do mesmo chef (schema SQL).
- Ledger SQL append-only; cancelamentos geram compensação.
- Reset demo V4 remove apenas `@duchef_v4_offline_demo`, sem tocar no DuChefContext.
