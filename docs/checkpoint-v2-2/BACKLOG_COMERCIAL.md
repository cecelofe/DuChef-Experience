# Backlog Comercial — Próximas Etapas (Não Implementado na V2.2)

Este documento registra exclusivamente as próximas etapas para evolução comercial do DuChef após a aprovação visual e funcional da versão demonstrativa certificada (`duchef-v2.2-demo-certified`). **Nenhum item abaixo faz parte desta entrega.**

---

## Fase 1 — Backend, Banco de Dados & Autenticação Real
- Substituir persistência local (`AsyncStorage`) por API REST/GraphQL com banco relacional (**PostgreSQL**) e migrações versionadas.
- Implementar cadastro e autenticação real (JWT com refresh token, login social Apple/Google, verificação por e-mail/SMS e recuperação de senha).
- Aplicar controle de acesso baseado em papéis (**RBAC**: Cliente, Profissional, Admin) no servidor, com trilha de auditoria para alterações de status, orçamento e aprovações.

## Fase 2 — Pagamentos Reais, Split & Fiscal
- Integrar gateway de pagamentos compatível com marketplace (**split de pagamento** entre taxa da plataforma e repasse líquido ao chef) suportando Pix, Cartão de Crédito e Apple Pay/Google Pay.
- Garantir **idempotência distribuída** (chaves `Idempotency-Key` no servidor e processamento seguro de webhooks assinados) alinhada ao modelo já desenhado no `domainStore`.
- Implementar regras reais de retenção/escrow, políticas automáticas de estorno por janela de cancelamento e emissão/gestão fiscal (**NFS-e** / informe de rendimentos).

## Fase 3 — Verificação de Profissionais, Segurança Alimentar & Contratos
- Fluxo real de **KYC / validação documental** (CPF/CNPJ, antecedentes, certificado de boas práticas e vigilância sanitária) antes da ativação no catálogo.
- Termos de responsabilidade formalizados e registro auditável do aceite de restrições alimentares/alergias graves entre cliente e profissional.

## Fase 4 — Tempo Real, Geolocalização & Notificações
- Chat em tempo real via **WebSockets** com upload seguro de mídia em object storage (S3/GCS) e moderação.
- Push notifications nativas (**APNs** no iOS e **FCM** no Android) para novas propostas, confirmações de pagamento, início de deslocamento e mensagens.
- Integração com API de mapas, geocodificação de endereços, cálculo real de distância/trânsito e confirmação de rota.

## Fase 5 — Observabilidade, LGPD & Publicação nas Lojas
- Adequação completa à **LGPD** (consentimento explícito, exportação e exclusão de dados pessoais, criptografia em trânsito e repouso).
- Telemetria e monitoramento em produção (**Sentry** para crashes JS/nativos, métricas de conversão e logs estruturados).
- Configuração de builds de produção via **EAS Build**, assinatura digital (Apple Developer / Google Play Console), testes de beta fechado (TestFlight / Internal Testing) e submissão oficial às lojas.
