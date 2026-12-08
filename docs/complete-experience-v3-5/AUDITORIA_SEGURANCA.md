# Auditoria de Segurança — V3.5 (ambiente demonstrativo)

> Este relatório descreve segurança **demonstrativa e local**. Não há backend, autenticação real, RLS aplicada ou conformidade jurídica integral nesta entrega.

## Identidade e acesso

- Perfis Cliente/Profissional/Administrador são trocados localmente (`setRole`); não há senha, token de sessão real ou MFA.
- DuChef Live valida participante por `participantIds` (chef e cliente) e admin apenas com sessão ativa (`canAccessLiveSession`).
- Admin RBAC demo: `canAdminAccessModule` restringe módulos por papel (`super_admin`, `operacoes`, `financeiro`, `suporte_seguranca`).
- Navegação administrativa é local; não há segregação de rede ou backend.

## Finanças e idempotência

- Todo cálculo usa centavos inteiros (`toCents`, `fromCents`).
- Pagamento, aceite de proposta, saque, repasse, despesa extra e cancelamento possuem guardas de idempotência.
- `verifyLedgerConsistency` valida comissão + líquido = bruto, códigos únicos, agenda sem sobreposição, repasses e sessões Live.
- O provider demo de pagamento usa `idempotencyKey` e devolve a mesma referência em replay.

## DuChef Live

- **Vitrine honesta**: em `real_gps` a sessão nasce com `gpsAwaitingFirstFix: true` e o mapa **não** exibe a coordenada ilustrativa como posição real.
- **Validação**: latitude −90..90, longitude −180..180, timestamp finito e não futuro (>5 min rejeitado), accuracy ≥ 0.
- **Progressão demo**: `advanceDemoLiveSession` só altera sessões `mode === 'demo'`.
- **Relay opcional** (`server/duchef-live-relay.mjs`):
  - tokens distintos de publicação e leitura;
  - `location`/`stop` exigem publisher; `stream` exige viewer;
  - `POST /sessions` com ID existente retorna 409 (sem sequestro/sobrescrita);
  - payload máximo 64 KiB, validação de coordenadas, CORS restrito aos métodos;
  - purga imediata ao encerrar e varredura de retenção a cada 60 s (24 h).
- **Retenção no app**: `purgeExpiredLiveSessions` encerra e zera coordenadas/rota após o prazo; mantém no máximo 20 sessões encerradas.
- **Teste local do relay (2026-12-08)**: `health 200`, `create 201`, `duplicate 409`, `location com token viewer 403`, `location com publisher 200`, `coordenada inválida 400`, `stop 200`. Sessão purgada ao encerrar.

## Privacidade e LGPD (demo)

- Consentimentos versionados (`termos_uso`, `politica_privacidade`, `localizacao_foreground`, `notificacoes`).
- Exportação local de dados em JSON; anonimização local encerra sessões ativas e limpa endereços.
- Endereço residencial mascarado fora da autorização e após encerramento.
- Reset do Demo Center remove apenas chaves demo do AsyncStorage (`@duchef_v3_marketplace_360`, legado V2.2, `@duchef_v35_cart_demo`, histórico de busca).

## Dados e dependências

- Nenhum segredo real é usado. `EXPO_PUBLIC_DUCHEF_LIVE_RELAY` é uma URL local opcional.
- Não há conexão com banco de produção, pagamento real ou API paga.
- Dependências instaladas via `package-lock.json`; `npm audit` não faz parte do gate desta missão.
- Documentos e endereços sintéticos; nenhum CPF/CNPJ real.

## Riscos residuais e limitações

1. Tudo roda no cliente: usuário com acesso ao dispositivo pode alterar o AsyncStorage.
2. RBAC e permissões são demonstrativos; não substituem autorização de backend.
3. O relay local não tem TLS, rate limiting de produção ou autenticação forte.
4. Sem RLS efetiva: o schema SQL possui políticas planejadas, mas não há banco conectado.
5. Sem auditoria imutável; logs são locais e limitados a 80 entradas.
6. Não há declaração de conformidade jurídica integral.
