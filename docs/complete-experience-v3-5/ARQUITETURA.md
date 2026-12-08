# Arquitetura — DuChef V3.5

## Visão em camadas

```
┌──────────────────────────────────────────────────────────────┐
│ UI (Expo Router, React Native Web)                           │
│ app/*.tsx · components/ui · components/live                  │
├──────────────────────────────────────────────────────────────┤
│ Estado de tela e sessão                                      │
│ DuChefContext · CartContext · DemoRuntimeContext             │
├──────────────────────────────────────────────────────────────┤
│ Domínio puro (sem React)                                     │
│ bookingRules · pricing · domainStore · domainStoreV3         │
│ modalities · recurrence · safetyAndDelivery · aiEngine       │
├──────────────────────────────────────────────────────────────┤
│ Providers (contratos substituíveis)                          │
│ auth · payment · map · location · realtime · notifications   │
│ storage · ai · data                                          │
├──────────────────────────────────────────────────────────────┤
│ Infra local                                                   │
│ AsyncStorage · relay SSE opcional · Expo Location            │
└──────────────────────────────────────────────────────────────┘
```

## Fluxo de reserva

1. UI coleta intenção (chef, modalidade, data, convidados, restrições).
2. `validateBookingCreation` valida agenda, capacidade, cupom, valores e restrições.
3. `calculateBookingPrice` calcula tudo em centavos.
4. `applyCreateBooking` grava reserva `solicitado` e notificação.
5. Aceite/pagamento/etapas passam por `validateStatusTransition` e guardas de idempotência.
6. `verifyLedgerConsistency` audita o estado completo; testes cobrem o ciclo.

## Fluxo Live

```
booking autorizado → createLiveSessionForBooking
   ├─ demo: rota ilustrativa + avanço controlado
   └─ real_gps: aguarda primeira leitura; UI não mostra âncora como GPS
updateLiveRealCoordinate → validateLiveCoordinate → sessão
relay opcional (env) → tokens separados + retenção
app encerra/expira → purgeExpiredLiveSessions
```

## Providers

Arquivo: `src/providers/contracts.ts`, `demoProviders.ts`, `apiProviders.ts`, `index.ts`.

| Provider | Demo funcional | API real |
|---|---|---|
| Auth | Sessão local por papel | Não configurado (erro explícito) |
| Payment | Autorização/estorno simulados idempotentes | Não configurado |
| Map | Rota/anchor ilustrativo + atribuição | Não configurado |
| Location | Permissão + watch em primeiro plano | Não configurado |
| Realtime | SSE opcional se env definida | Não configurado |
| Notifications | Registro local, sem push | Não configurado |
| Storage | AsyncStorage | Não configurado |
| AI | Recomendações determinísticas | Não configurado |
| Data | Chefes da base sintética | Não configurado |

Seleção: `EXPO_PUBLIC_DUCHEF_PROVIDER=demo|api` (padrão `demo`). O modo `api` falha alto e claro, sem simular produção.

## Persistência

- `@duchef_v3_marketplace_360`: estado principal (chefs, reservas, propostas, conversas, finanças, Live, consentimentos, logs).
- `@duchef_v2_2_certified`: migração legada.
- `@duchef_v35_cart_demo`: sacola e histórico de pedidos demo.
- `@duchef_v35_search_history`: buscas recentes.
- Hidratação bloqueia a montagem interativa até concluir (evita cliques perdidos).

## Navegação

- Stack raiz: todas as rotas fora das tabs.
- Tabs Cliente/Pro: posição inferior no celular e lateral no desktop (React Navigation 7 `tabBarPosition`).
- Rotas antigas preservadas; deep links do Demo Center usam parâmetros (`module`, `mode`, `tab`, `bookingId`).

## Extensões futuras

- Trocar `demoProviders` por implementações reais sem alterar telas.
- Aplicar RLS e contratos de API descritos em `BACKLOG_DADOS_REAIS.md`.
- Substituir mapa ilustrativo por provedor autorizado com atribuição.
