# Backlog para Dados e Integrações Reais

Nada nesta lista está conectado nesta missão. A arquitetura já expõe contratos em `src/providers`.

## 1. Autenticação e identidade

- Substituir `AuthProvider` demo por OIDC/senha com MFA e sessões revogáveis.
- Definir papéis reais e vínculo usuário↔profissional↔empresa.
- Implementar verificação de documentos com provedor autorizado e consentimento.
- Remover qualquer confiança em `role` local; autorização sempre no backend.

## 2. Banco de dados e RLS

- Revisar `docs/marketplace-v3/DATABASE_SCHEMA.sql`; aplicar migrações versionadas.
- Criar políticas RLS para **todas** as entidades privadas: bookings, proposals, conversations, messages, addresses, delivery, live sessions, payments, payouts, verification profiles, consents, audit logs, recurring plans.
- Isolar dados por tenant quando houver empresas.
- Implementar funções `security definer` apenas quando indispensáveis e auditadas.
- Testar RLS com usuários reais em ambiente de staging.

## 3. Pagamentos e financeiro

- Provedor de pagamento com tokenização, 3DS e webhooks assinados.
- Manter centavos inteiros; nenhuma conversão flutuante.
- Idempotência persistente por chave + ledger imutável.
- Conciliação, estornos, repasses, retenção e antecipação.
- KYC/KYB para profissionais e empresas.
- Nenhuma cobrança real antes de aprovação jurídica/fiscal.

## 4. Mapas, localização e entregas

- Provedor de mapas autorizado (Google/Mapbox/OSM self-hosted) com atribuição.
- Geocodificação de endereços e validação de CEP.
- Rotas reais, trânsito e ETA com contrato de SLA.
- GPS em segundo plano somente com consentimento explícito, política de retenção e kill switch.
- Relay de produção com TLS, autenticação por participante, rate limiting, auditoria e expiração.
- Integração com entregadores parceiros; nenhum entregador real nesta demo.

## 5. Notificações e realtime

- Push notifications (APNs/FCM) com preferências por canal.
- WebSocket/SSE de produção com reconexão, backoff e presença.
- E-mails transacionais e SMS com templates aprovados.

## 6. Arquivos e IA

- Storage de imagens com moderação, licenças e CDN.
- Processamento de imagem/áudio real (Whisper/vision) somente com provedor autorizado; nunca apresentar resultado simulado como real.
- Avaliação de viés, privacidade e retenção de prompts.
- Custos e quotas por plano.

## 7. Observabilidade e segurança

- Logs estruturados, métricas, tracing e alertas.
- Auditoria imutável com retenção legal.
- Gestão de segredos (não usar `EXPO_PUBLIC_*` para segredos).
- Pentest, SAST/DAST, dependabot e resposta a incidentes.
- Plano de continuidade e backup testado.

## 8. Migração do demo

1. Implementar `apiProviders` mantendo as interfaces atuais.
2. Ativar `EXPO_PUBLIC_DUCHEF_PROVIDER=api` em staging.
3. Migrar dados sintéticos para seeds de staging.
4. Rodar contrato de testes (mesmos invariantes financeiros).
5. Remover dados demo do ambiente de produção.
6. Documentar limitações e consentimentos ao usuário.

## Critérios de saída

- RLS testada e comprovada; nenhuma tabela privada sem política.
- Pagamentos idempotentes conciliados.
- Localização com retenção e opt-in verificáveis.
- Nenhuma simulação apresentada como dado real.
