# APIs futuras e arquitetura de providers

Nenhuma API externa está ativa. O app usa providers demo (`src/providers/*`) e o Admin exibe a matriz de integrações futuras.

| Domínio | Provider futuro | Variáveis previstas | Estado |
|---|---|---|---|
| Banco | PostgreSQL / Supabase | `DATABASE_URL`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Não conectado |
| Pagamentos | Asaas | `ASAAS_API_KEY`, `ASAAS_WEBHOOK_SECRET` | Simulado local |
| Mapas | Google Maps / Mapbox | `EXPO_PUBLIC_MAPS_KEY` | Mapa SVG/ilustrativo |
| Push | Expo Push | `EXPO_PUSH_TOKEN`, `EXPO_ACCESS_TOKEN` | Não enviado |
| E-mail | Resend | `RESEND_API_KEY`, `RESEND_FROM` | Não enviado |
| IA | Gemini | `GEMINI_API_KEY` | Motor local determinístico |
| IA | DeepSeek | `DEEPSEEK_API_KEY` | Não conectado |
| CEP | ViaCEP | Nenhuma obrigatória | Endereço manual |
| Mensageria | WhatsApp Cloud API | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | Não conectado |
| Storage | S3/Supabase Storage | `STORAGE_BUCKET`, `STORAGE_KEY` | Arquivos demo |
| Monitoramento | Sentry/OTel | `SENTRY_DSN`, `OTEL_ENDPOINT` | Não conectado |
| Live | Relay WebSocket | `EXPO_PUBLIC_LIVE_RELAY_URL` | Relay local desligado |

## Contratos recomendados

- **Idempotência** obrigatória em pagamentos, repasses, cancelamentos e webhooks (`idempotency_keys`, `webhook_receipts`).
- **Outbox** transacional para notificações e eventos (`outbox_events`).
- **Ledger append-only** para dinheiro; nenhum UPDATE em lançamento.
- **RLS** no banco; backend usa role de serviço separado, nunca no cliente.
- **Webhooks** com assinatura, replay protection e timestamp.
- **LGPD**: consentimento, exportação, exclusão/anonimização e retenção.
- **Live**: tokens efêmeros, retenção curta, GPS só com permissão explícita.

## O que falta antes de conectar

1. Executar e certificar o SQL em PostgreSQL descartável.
2. Implementar autenticação real e trigger `auth.users → profiles`.
3. Criar endpoints/Edge Functions com validação server-side.
4. Configurar secrets fora do repositório.
5. Testar sandbox de cada provider, idempotência e falhas.
6. Revisar contratos, privacidade e termos.
7. Fazer backup/restore e teste de carga.
