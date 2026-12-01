# DuChef Live — Especificação Técnica V3

## 1. Modalidades Suportadas
1. `chef_a_caminho` — Deslocamento do chef/assador até a residência do cliente.
2. `entrega_refeicao` — Entrega de refeição pronta ou kit gastronômico.
3. `entrega_encomenda` — Entrega de encomenda de confeitaria, buffet ou marmitas.

## 2. Pré-condições e Segurança
- **Autorização obrigatória:** `canStartLiveTracking(booking)` só autoriza sessões para reservas com pagamento simulado confirmado e status ativo (`pago_simulado`, `preparo`, `embalando`, `saiu_entrega`, `a_caminho`, `chegou`, `em_andamento`).
- **Controle de acesso:** apenas o cliente titular (`clientName`), o profissional designado (`chefId`) e o painel operacional enquanto `session.status === 'ativa'` podem ler a sessão (`canAccessLiveSession`).
- **Auto-encerramento:** concluir (`concluido`), entregar (`entregue`), validar PIN de entrega ou cancelar (`cancelado`) encerra automaticamente toda sessão ativa associada, mascara o endereço de destino (`maskResidentialAddress`) e marca a sessão como encerrada.
- **Coordenada obsoleta:** qualquer posição com idade maior que `90.000 ms` (`staleThresholdMs`) é destacada no `LiveMapView` como última posição conhecida, nunca mascarada como tempo real.

## 3. Modos de Rastreamento
- **Simulação Demonstrativa (`demo`):** avança determinísticamente sobre waypoints entre âncoras da cidade via `advanceDemoLiveSession`. Nunca alega ser localização GPS real.
- **GPS Real em Primeiro Plano (`real_gps`):** solicita permissão explícita via `expo-location` (iOS/Android) ou `navigator.geolocation` (Web) através de `src/services/live/locationAdapter.ts`. Erros de permissão negada, serviço de localização desligado ou perda de sinal são exibidos diretamente na tela sem gerar coordenadas falsas.
- **Limitação honesta em Expo Go:** rastreamento em segundo plano (com app minimizado/tela bloqueada) requer *custom native development build* com permissões nativas (`NSLocationAlwaysAndWhenInUseUsageDescription` no iOS e `ACCESS_BACKGROUND_LOCATION` + serviço em primeiro plano no Android), não habilitado nesta demonstração Expo Go.

## 4. Protocolo do Relay SSE Local (`server/duchef-live-relay.mjs`)
- `POST /sessions` -> cria sessão isolada com `sessionId`, `bookingId`, `token`.
- `POST /sessions/:id/location` (Header `x-duchef-live-token`) -> publica coordenada e transmite evento SSE `location` aos assinantes autorizados.
- `GET /sessions/:id/stream?token=` -> stream SSE (`connected`, `location`, `stopped`); tokens divergentes recebem HTTP `403`.
- `POST /sessions/:id/stop` (Header `x-duchef-live-token`) -> encerra stream SSE, envia evento `stopped` e purga a sessão e o histórico de coordenadas da memória.
