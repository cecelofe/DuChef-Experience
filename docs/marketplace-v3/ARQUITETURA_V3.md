# Arquitetura Técnica — DuChef V3 (Smart Marketplace 360)

**Base:** `duchef-v2.2-demo-certified` (`f64ae5b1c4aafc760c4716f4400a8ca45102a896`)  
**Armazenamento local V3:** `@duchef_v3_marketplace_360` (com migração automática preservando dados de `@duchef_v2_2_certified`).

---

## 1. Visão Arquitetural em Camadas

1. **Apresentação & Navegação Clean (`app/`):**
   - Mantém exatamente as 5 abas principais do Cliente (`client/`) e do Profissional (`pro/`) + entrada ágil (`/`) e Painel Administrativo (`admin/`), sem poluição visual.
   - Fluxos aprofundados ficam em rotas contextuais:
     - `/live/[bookingId]` — DuChef Live (mapa, GPS real vs modo demo, controles do cliente e do chef).
     - `/help` — Central de Ajuda, incidentes, denúncias e abertura/acompanhamento de chamados.
     - `/booking/[id]` — Central única de acompanhamento (fluxo presencial + entrega + segurança + despesas extras).
2. **Motor de Domínio Puro & Idempotente (`src/services/`):**
   - `domainStore.ts`: transições síncronas puras sobre `PersistedState` (`stateRef.current` + `commitState`), preservando 100% da integridade contábil V2.2 (`verifyLedgerConsistency`).
   - `modalities.ts`: catálogo e regras das 13 modalidades (`presencial` vs `entrega`, campos contextuais, limites de duração, capacidade e entrega).
   - `bookingRules.ts` & `pricing.ts`: validação de entradas, conflitos de janela, propostas imutáveis, centavos exatos, gorjetas, entregas e despesas extras aprovadas.
   - `safetyAndDelivery.ts`: geração/validação de códigos de chegada e entrega (TTL + máx. 3 tentativas + uso único), check-in/out, incidentes, bloqueios e contato de confiança.
   - `recurrence.ts`: planejamento recorrente (`semanal`, `quinzenal`, `mensal`, `refeicoes_semana`, `entregas_recorrentes`, `evento_repetido`) com validação individual de conflito de agenda por ocorrência.
   - `privacyAndAudit.ts`: RBAC administrativo simulado, trilha de auditoria (`AuditLogEntry`), consentimentos LGPD, retenção de localização e exportação/exclusão local.
3. **Módulo DuChef Live Desacoplado (`src/services/live/` + `server/duchef-live-relay.mjs`):**
   - `geo.ts`: projeção geográfica, cálculo Haversine, ETA aproximado (`etaApproximate: true`), mascaramento de endereço residencial fora de sessão autorizada e detecção de coordenada obsoleta (`staleThresholdMs = 90s`).
   - `locationAdapter.ts`: abstrai `expo-location` (iOS/Android foreground) e `navigator.geolocation` (Web), tratando permissão negada, GPS desligado e perda de sinal. Nunca declara rastreamento em segundo plano sem build nativa dedicada.
   - `realtimeTransport.ts`: conecta-se opcionalmente ao servidor SSE local isolado (`server/duchef-live-relay.mjs` na porta `8091`) ou ao barramento local com token de participante, encerrando automaticamente ao concluir ou cancelar o serviço.
4. **Contratos de Produção (`src/services/contracts/productionContracts.ts` & `docs/marketplace-v3/DATABASE_SCHEMA.sql`):**
   - Modela todas as `20` entidades PostgreSQL, políticas RLS e interfaces assíncronas prontas para backend real.
