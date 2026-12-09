# Backlog de produção

## Bloqueadores absolutos

1. **Executar e certificar o SQL** em PostgreSQL descartável; corrigir erros de sintaxe/ordem/constraints e rodar os três testes.
2. **Autenticação real** e trigger `auth.users → profiles`; remover qualquer dependência de perfil demo para autorização.
3. **RLS validada por usuário** em Supabase staging, incluindo testes negativos e admin.
4. **Backup/restore** testado e política de retenção.
5. **Nenhum dado real** até concluir privacidade, contratos e revisão jurídica.

## Integrações

- Asaas: assinatura, chaves, webhooks idempotentes, conciliação e estornos.
- Maps: geocoding, rotas e limites de uso; fallback sem mapa.
- Expo Push/Resend/WhatsApp: outbox, opt-in, rate limit e templates.
- Gemini/DeepSeek: chaves server-side, moderação, custos e privacidade.
- Storage: upload assinado, antivírus, criptografia e retenção.
- Monitoramento: Sentry/OpenTelemetry, alertas e auditoria.

## Produto e operação

- Sincronização offline-first com resolução de conflitos e idempotência.
- Catálogo real com imagens, nutrição, alergênicos e food safety.
- Verificação documental com OCR/criptografia e revisão humana.
- Entregas reais com provedor logístico e PIN hasheado.
- Live real com relay autenticado, TTL e consentimento de GPS.
- Relatórios financeiros conciliados e fechamento mensal.
- CRM/estoque com fornecedores, compras e custos.
- Testes de carga, acessibilidade WCAG, localização e internacionalização.
- Android/iOS builds assinados e TestFlight/Play internal testing.

## Dívidas técnicas

- Unificar definitivamente o store local com o backend (hoje há DuChefContext + DemoDataContext).
- Consolidar máquina de estados de pedidos/reservas em um único serviço.
- Migrar gráficos para biblioteca acessível se necessário; hoje SVG próprio.
- Revisar todas as políticas RLS com equipe de segurança.
- Remover textos “demo” e dados sintéticos do build de produção.
- Criar feature flags reais e desligar Demo Center em produção.
