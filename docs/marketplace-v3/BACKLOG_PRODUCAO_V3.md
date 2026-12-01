# Backlog de Produção — Pós DuChef V3 Demo

Para transformar a demonstração DuChef V3 Smart Marketplace 360 em operação comercial real:

1. **Banco Gerenciado & Autenticação Server-Side**
   - Provisionar PostgreSQL / Supabase aplicando integralmente [DATABASE_SCHEMA.sql](DATABASE_SCHEMA.sql) e políticas **Row-Level Security (RLS)** reais baseadas em JWT (`super_admin`, `operacoes`, `financeiro`, `suporte_seguranca`, `client`, `pro`).
2. **Gateway Financeiro Real & Split de Pagamentos**
   - Integrar PSP com split nativo (Pix + Cartão + Webhooks idempotentes), custódia (*escrow*) até validação de chegada/entrega, estorno automático e cobrança recorrente com tokenização segura.
3. **KYC, Antecedentes & Segurança Alimentar**
   - Validação documental real de CPF/CNPJ, certidão de manipulação de alimentos/ANVISA, verificação de identidade facial e fluxo formal de seguro/disputas.
4. **DuChef Live em Produção (Background GPS + Push)**
   - Gerar builds nativos EAS (`development` / `production`) com permissões de localização em segundo plano (`expo-task-manager`), serviço WebSocket/Redis gerenciado e tiles vetoriais comerciais / API de tráfego para ETA em tempo real.
   - Integrar Expo Push Notifications / APNs / FCM respeitando `NotificationPreferences`.
5. **Compliance LGPD & DPO**
   - Endpoint backend assíncrono para exportação formal em até 15 dias, retenção automática via cron/TTL para dados efêmeros do DuChef Live e registro imutável de consentimentos e auditoria.
