# Matriz de Auditoria Completa — DuChef V2.2 -> V3 (Smart Marketplace 360)

**Base auditada:** Tag `duchef-v2.2-demo-certified` / commit `f64ae5b1c4aafc760c4716f4400a8ca45102a896`  
**Worktree V3:** `/Users/Marcelofe/Downloads/DuChef-V3` (`feature/duchef-v3-smart-marketplace-360`)

---

## 1. Inventário de Arquivos Auditados (V2.2)

- **Rotas (`app/`):** `_layout.tsx`, `index.tsx`, `onboarding.tsx`, `find-chef.tsx`, `chef/[id].tsx`, `experience/[id].tsx`, `booking/new.tsx`, `booking/[id].tsx`, `chat/[id].tsx`, `client/{_layout,index,explore,bookings,messages,profile}.tsx`, `pro/{_layout,index,agenda,services,messages,profile}.tsx`, `admin/index.tsx`.
- **Domínio (`src/`):** `types/duchef.ts`, `store/DuChefContext.tsx`, `services/{domainStore,bookingRules,pricing,aiEngine}.ts`, `utils/dates.ts`, `data/{categories,chefs,dishes,experiences,photos,reviews,seed}.ts`, `components/ui/{BrandMark,CleanChefCard,CleanPrimitives}.tsx`, `__tests__/run-tests.ts`, `e2e/duchef.spec.ts`.

---

## 2. Matriz de Classificação dos Recursos

Legenda oficial: **Implementado** · **Parcialmente implementado** · **Simulado** · **Ausente** · **Inconsistente** · **Necessita melhoria** · **Dependente de infraestrutura externa**

| Domínio / Requisito V3 | Estado na V2.2 | Evidência / Achado na Auditoria | Ação Planejada na V3 |
|---|---|---|---|
| **1. Onboarding, perfis e troca de papel** | Simulado / Implementado | `app/index.tsx` e `onboarding.tsx` salvam perfil local em `AsyncStorage`; sem login/auth real | Preservar entrada ágil + adicionar sessão local multi-usuário/RBAC simulado + contratos reais |
| **2. Descoberta, busca, filtros e favoritos** | Implementado | `app/client/index.tsx` e `explore.tsx` filtram `27` chefs aprovados com comparador e mapa simples de pontos | Enriquecer com `13` modalidades e link rápido contextual sem poluir Home |
| **3. Motor de precificação & contabilidade em centavos** | Implementado | `pricing.ts` + `domainStore.ts` + `verifyLedgerConsistency` garantem soma exata e idempotência | Expandir para gorjeta opcional, taxa de entrega, despesas adicionais aprovadas e relatório de conciliação |
| **4. Travas V2.2 (propostas, agenda, pagamento, preparo, alergias)** | Implementado | Todas as 11 travas da V2.2 cobertas em `15/15` testes unitários e `6/6` E2E | Preservar integralmente e estender ao fluxo de entrega, check-in presencial e recorrências |
| **5. DuChef Live (rastreamento em tempo real, mapa, GPS real)** | **Ausente** | `explore.tsx` tem apenas mapa estático ilustrativo sem rotas, marcadores ao vivo ou GPS (`expo-location` ausente na V2.2) | Criar módulo `src/services/live/`, `LiveMapView.tsx`, `app/live/[bookingId].tsx`, `expo-location` e servidor local SSE isolado (`server/duchef-live-relay.mjs`) |
| **6. 13 Modalidades completas de contratação** | **Parcialmente implementado** | Categorias existem, mas wizard (`booking/new.tsx`) trata todas iguais sem fluxo de entrega vs presencial ou campos por modalidade | Criar `src/services/modalities.ts` com regras, capacidades, fluxo (`presencial`/`entrega`) e campos contextuais |
| **7. Central única de acompanhamento (presencial + entrega)** | **Parcialmente implementado** | `app/booking/[id].tsx` cobre apenas fluxo presencial básico; faltam etapas `chegou`, `embalando`, `saiu_entrega`, `entregue` | Evoluir `app/booking/[id].tsx` para suportar fluxo presencial e fluxo de entrega sem pular etapas |
| **8. Entregas e logística completa** | **Ausente** | Sem endereços favoritos, raio/taxa de entrega diferenciada, retirada no local, código de entrega, tentativas ou destinatário ausente | Implementar logística completa diferenciando entrega do chef, retirada e entrega parceira demo |
| **9. Segurança presencial (código chegada, check-in/out, incidente, contato confiança)** | **Ausente** | Sem PIN de chegada com TTL/limite de tentativas, check-in/out, incidente ou compartilhamento voluntário | Implementar em `safetyService` + UI contextual na Central de Acompanhamento e Perfil |
| **10. Verificação profissional e revisão documental** | **Parcialmente implementado** | `admin/index.tsx` muda status `approved`/`pending`/`suspended`, porém sem cadastro documental estruturado (CPF/CNPJ demo, sanitário, bancário mascarado, termos) | Estruturar formulário no Pro + central detalhada de revisão no Admin (explicitamente demo, sem documentos reais) |
| **11. Segurança alimentar profunda (ingredientes, contaminação cruzada, conservação)** | **Parcialmente implementado** | V2.2 exige `dietaryConfirmationRequired`; faltam ingredientes por prato, riscos cruzados, substituições e conservação | Estruturar `FoodSafetyProfile` em pratos/menus/reservas, bloqueando remoção de restrições após contratação |
| **12. Compras, despesas extras e desperdício** | **Parcialmente implementado** | `pro/services.tsx` tem checklist estática (`ShoppingItem`); sem cálculo proporcional por convidados, aprovação de extras no chat ou log de desperdício | Gerar compras por cardápio × convidados + fluxo de aprovação de despesa adicional pelo cliente (nunca silencioso) |
| **13. DuChef Pro 360 (agenda diária/semanal/mensal, entregas, KPIs)** | **Parcialmente implementado** | Pro tem Hoje, Agenda simples, Serviços e Perfil; faltam visões semanal/mensal, ficha técnica, KPIs e gestão de entregas | Integrar no `pro/` mantendo `Hoje` focado na próxima ação |
| **14. Reservas recorrentes (semanal/quinzenal/mensal/marmitas)** | **Ausente** | Sem entidade `RecurringPlan` nem validação individual de ocorrências | Criar engine `recurrence.ts` com edição, pausa e cancelamento sem cobrança real |
| **15. Chat avançado (alterações, custos extras, status leitura/envio/falha/reenvio, bloqueio)** | **Parcialmente implementado** | Chat suporta texto, foto demo, cardápio, orçamento e áudio fake; falta estado de envio/falha/reenvio, aprovação de extras e bloqueio/denúncia | Evoluir `chat/[id].tsx` + `DuChefContext.tsx` + fila de reenvio |
| **16. Notificações & preferências configuráveis** | **Parcialmente implementado** | Lista de notificações existe, sem preferências granulares nem disparo automático em novos eventos V3 | Adicionar preferências configuráveis e disparo automático em todo evento operacional |
| **17. Central de ajuda completa e resolução de problemas** | **Parcialmente implementado** | Admin vê `SupportTicket`, `AdminReport`, `AdminDispute`, mas Cliente/Pro não têm central de ajuda dedicada nem abertura de chamado vinculada à reserva | Criar `app/help.tsx` acessível no acompanhamento, chat, live e perfis |
| **18. Inteligência gastronômica avançada** | **Simulado / Necessita melhoria** | `aiEngine.ts` recomenda chefs e calcula margem básica; faltam comparador de propostas, informações ausentes e planejamento semanal | Expandir `aiEngine.ts` mantendo transparência estrita (sem inventar disponibilidade/nutrição) |
| **19. Painel Administrativo 360 & RBAC simulado** | **Parcialmente implementado** | `admin/index.tsx` tem `15` módulos; faltam Serviços, Entregas, Mapa Operacional restrito, Cancelamentos, Reembolsos, Auditoria, Segurança e RBAC | Expandir para os `22` módulos com papéis administrativos simulados (`super_admin`, `operacoes`, `financeiro`, `suporte_seguranca`) |
| **20. Contratos de produção (PostgreSQL + RLS + Backend)** | **Ausente** | Tudo acoplado ao estado local em `AsyncStorage` | Entregar `DATABASE_SCHEMA.sql` (20 entidades + políticas RLS) e `productionContracts.ts` |
| **21. LGPD, consentimentos, exportação e exclusão de conta** | **Ausente** | Sem registro de consentimentos, política de retenção de GPS, exportação JSON ou exclusão/anonimização local | Implementar em `privacyService.ts` + telas de privacidade + documento de auditoria sem falsa certificação jurídica |
| **22. Comunicação real entre dispositivos & Push em produção** | **Dependente de infraestrutura externa** | Sem servidor hospedado nem chaves APNs/FCM em produção | Fornecer servidor SSE local isolado (`server/duchef-live-relay.mjs`) para demonstração real em rede local e contratos para push/WS em produção |

---

## 3. Achados Críticos da Auditoria (Gaps, Botões e Riscos)

1. **Avaliação de Provedores de Mapas (iOS, Android e Web sem API paga):**
   - `react-native-maps` exige Google Maps API Key paga no Android e falha diretamente no `expo export --platform web` sem wrapper customizado.
   - `Mapbox` exige token pago/rate-limited e native build (incompatível com Expo Go padrão SDK 58).
   - **Solução escolhida para V3:** Componente nativo multiplataforma `LiveMapView` usando `react-native-svg` geoprojetado (latitude/longitude reais interpoladas sobre malha viária urbana estilizada, marcadores interativos, polilinha de trajeto e botão de centralizar) + abertura explícita de rota externa via `Linking` (Apple Maps / Google Maps / OpenStreetMap com atribuição `© OpenStreetMap`). Funciona 100% em **iOS, Android (Expo Go), Web e CI headless** sem chaves pagas.
2. **Ação sem persistência real de privacidade no Admin/Cliente:** `resetDemoData` existia, mas não havia exportação de dados pessoais nem exclusão/anonimização de conta nem consentimento explícito de GPS.
3. **Acompanhamento de suporte inacessível ao cliente/chef:** tickets existiam no Admin, porém não havia rota dedicada (`/help`) para cliente e profissional abrirem e acompanharem chamados vinculados a uma reserva.
4. **Risco de mutação silenciosa:** V2.2 já protegia propostas; V3 precisa garantir que **despesas extras de ingredientes** sigam a mesma regra de aprovação explícita antes de alterar o total.
