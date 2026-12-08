# Matriz de Funcionalidades — V3.5

Classificação: **F** funcional · **D** demonstrativa funcional · **P** parcial · **A** ausente · **API** depende de integração real documentada.

| Módulo | Funcionalidade | Status | Onde | Evidência |
|---|---|---|---|---|
| Entrada | Escolha de perfil Cliente/Pro/Admin | F | `app/index.tsx` | E2E V2-1 |
| Entrada | Tema claro/escuro | F | `DuChefContext` + tokens | Manual/E2E |
| Home | Busca, localização, notificações, sacola | F | `app/client/index.tsx` | E2E responsivo |
| Home | Categorias, recomendados, próximos, experiências | F | idem | E2E responsivo |
| Home | Pedidos ativos e contratar novamente | F | idem | Dados seed |
| Home | Ofertas e atalhos de jornadas | F | idem | Manual |
| Explorar | Busca por nome/especialidade/prato/bairro | F | `app/client/explore.tsx` | E2E manual |
| Explorar | Filtros de cidade, distância, preço, avaliação, capacidade, restrição | F | idem | Manual |
| Explorar | Ordenação, favoritos, histórico de busca, sugestões | F | idem | Manual |
| Explorar | Lista/mapa ilustrativo, comparação e paginação | F | idem | Manual |
| Encontrar chef | Questionário e recomendador rigoroso | F | `app/find-chef.tsx`, `aiEngine` | E2E V2-2 |
| Perfil | Abas Sobre/Cardápios/Avaliações/Políticas | F | `app/chef/[id].tsx` | E2E V3.5-2 |
| Perfil | Favoritar, compartilhar, chat, sacola | F | idem | E2E V3.5-2 |
| Perfil | Portfólio de pratos + adicionar à sacola | F | idem | E2E V3.5-2 |
| Contratação | Wizard 4 etapas, modalidades, entrega/retirada | F | `app/booking/new.tsx` | E2E V2/V3 |
| Contratação | Cupom, adicionais, restrições, recorrência | F | idem | E2E V2-3/V2-6 |
| Contratação | Resumo lateral no desktop | F | idem | Responsivo |
| Pagamento | Simulação idempotente em centavos | F | `applyConfirmSimulatedPayment` | Unit #9 |
| Sacola | Itens, quantidades, observações, entrega/retirada | D | `app/cart.tsx`, `CartContext` | E2E V3.5-2 |
| Sacola | Cupom, taxas, pagamento simulado, histórico | D | idem | E2E V3.5-2 |
| Pedidos | Reservas, orçamentos, estados, cancelamento | F | `app/client/bookings.tsx` | E2E V2-4 |
| Pedidos | Avaliação pós-conclusão | F | `app/booking/[id].tsx` | Unit/manual |
| Chat | Conversas, propostas, despesas extras | F | `app/chat/[id].tsx` | E2E V3-2 |
| Live | Sessão demo, rota, ETA, atraso, códigos | F | `app/live/[bookingId].tsx` | E2E V3-1 |
| Live | GPS real em primeiro plano | P/API | `locationAdapter` | Requer dispositivo |
| Live | Relay SSE opcional | P/API | `realtimeTransport`, `server/` | Desligado por padrão |
| Live | Retenção e limpeza de coordenadas | F | `purgeExpiredLiveSessions` | Unit V3.5 |
| Agora | Solicitação imediata, aceite/recusa/expiração | D | `app/agora.tsx` | E2E V3.5-3 |
| Eventos | Tipos, convidados, equipe, orçamento consolidado | D | `app/events.tsx` | Manual |
| Eventos | Cronograma, equipamentos, compras | D | idem | Manual |
| Empresas | Centro de custo, aprovação interna | D | `app/events.tsx?mode=company` | Manual |
| Família | Perfis e restrições individuais | D | `app/family.tsx` | Manual |
| Chef fixo | Recorrência semanal/quinzenal/mensal validada | F | idem + `recurrence.ts` | E2E V3.5-4 |
| Pro | Hoje, agenda, serviços, mensagens, perfil | F | `app/pro/*` | E2E V2-4 |
| Pro | Cardápios, custos, compras, assistente | F/D | `app/pro/services.tsx` | Manual |
| Pro | Modo cozinha com timers e checklist | D | `app/kitchen.tsx` | Responsivo |
| Pro | Carteira, extrato, saques demo | F | `app/pro/profile.tsx`, domain | Unit #9 |
| Admin | 22 módulos em 6 grupos + RBAC demo | F | `app/admin/index.tsx` | E2E V3-3 |
| Admin | Financeiro, repasses, cupons, auditoria | F | idem | E2E V2-4 |
| Admin | Deep links `?module=audit/security/disputes` | F | idem | Manual |
| Demo | 42 cenários em 4 grupos | D | `app/demo-center.tsx` | E2E V3.5-1 |
| Demo | Troca de perfil, rede, reset seguro | D | idem + `DemoRuntimeContext` | E2E V3.5-1 |
| Benefícios | Cupons, pontos, indicação, vale-presente | D | `app/benefits.tsx` | Manual |
| Benefícios | Clube e QR ilustrativo | D | idem | Manual |
| Dados | 150 chefs, 540 pratos, 80 experiências, 36 categorias | F | `src/data` | Unit V3.5 |
| Dados | 802 avaliações, 301 reservas, 150 propostas, 100 conversas | F | idem | Unit V3.5 |
| Arquitetura | Providers tipados demo/API | F/D | `src/providers` | Unit V3.5 |
| Segurança | LGPD demo, exportação, anonimização | F/D | `privacyAndAudit`, perfil | E2E V3-2 |
| Segurança | RLS de produção | API | `docs/marketplace-v3/DATABASE_SCHEMA.sql` | Backlog |
| IA | Recomendador, plano semanal, assistente Pro | F/D | `aiEngine` | Unit V2 |
| IA | Análise de imagens/voz reais | A | — | Backlog |

## Funcionalidades ausentes/limitadas declaradas

- Geocodificação real, mapas pagos, GPS em segundo plano e push notifications reais.
- Pagamentos, saques, repasses e cobranças reais.
- Backend/banco de produção, RLS efetivamente aplicada e autenticação real.
- Reconhecimento real de imagens/áudio; QR Code escaneável e PDF assinado.
- Publicação em lojas e validação em aparelhos físicos nesta rodada.
