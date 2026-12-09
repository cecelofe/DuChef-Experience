# Prontidão para Dados Reais — DuChef V3.5 → V4

**Data:** 2026-12-08
**Base:** V3.5 demonstrativa + correções do Quality Gate
**Veredito:** **pronta para planejar a V4 com dados reais; não pronta para produção.**

Este documento descreve o que já está preparado, o que precisa ser construído antes de conectar dados reais e os critérios de saída para a primeira integração segura.

---

## 1. Nível de prontidão

| Dimensão | Nível | Comentário |
|---|---|---|
| UI e jornadas | 🟢 Pronta para demo | 30 rotas × 3 viewports, 42 cenários, E2E completo |
| Domínio financeiro | 🟢 Pronta para contrato | Centavos inteiros, idempotência, ledger consistente |
| Dados sintéticos | 🟢 Pronta | 150 chefs, 303 reservas, determinístico e íntegro |
| Providers | 🟡 Contratos prontos | Demo funcional; API real falha explicitamente |
| Autenticação/autorização | 🔴 Ausente | Troca de papel local; sem backend/RLS |
| Pagamentos reais | 🔴 Ausente | Somente simulação; sem PSP/tokenização |
| Mapas/GPS | 🟡 Parcial | GPS em primeiro plano; mapas ilustrativos |
| Notificações | 🔴 Ausente | Sem push/e-mail/SMS reais |
| Arquivos/IA | 🔴 Ausente | Sem storage, moderação ou modelo real |
| Observabilidade | 🔴 Ausente | Logs locais; sem métricas/tracing |
| Conformidade | 🟡 Demo | LGPD simulada; sem certificação jurídica |

---

## 2. O que já está pronto para V4

- **Contratos tipados** em `src/providers/contracts.ts`: `AuthProvider`, `PaymentProvider`, `MapProvider`, `LocationProvider`, `RealtimeProvider`, `NotificationProvider`, `StorageProvider`, `AIProvider`, `DataProvider`.
- **Seleção explícita** `EXPO_PUBLIC_DUCHEF_PROVIDER=demo|api`; o modo API falha alto, sem simular produção.
- **Motor financeiro** em centavos, com comissão, taxa de serviço, descontos, gorjeta, despesas extras, repasses, estornos e idempotência.
- **Regras de reserva** revalidadas no aceite de proposta, agenda, capacidade, restrições e gate de pagamento.
- **Live seguro**: validação de coordenadas, GPS real honesto, tokens publisher/viewer, sem sobrescrita, retenção.
- **RLS planejada** em `docs/marketplace-v3/DATABASE_SCHEMA.sql` (necessita revisão e aplicação).
- **Dados sintéticos sintaticamente compatíveis** com os tipos de domínio e com o dicionário em `DICIONARIO_DADOS.md`.
- **Jornadas demonstrativas validadas** que definem o contrato funcional para a V4: cliente, pro, admin, eventos, família, benefícios, sacola, Live.

## 3. Bloqueadores antes de dados reais

### 3.1 Identidade e autorização
- Autenticação real (OIDC/senha), MFA opcional, sessões revogáveis.
- Vínculo usuário ↔ profissional ↔ empresa ↔ permissões.
- Guards de rota no app e autorização em cada endpoint; RBAC no backend.
- Remover confiança em `role` local como fronteira de segurança.

### 3.2 Banco e RLS
- Banco gerenciado, migrações versionadas e ambientes separados.
- RLS em **todas** as entidades privadas (reservas, propostas, chat, endereços, entregas, Live, pagamentos, repasses, verificações, consentimentos, auditoria, recorrências).
- Testes de RLS por papel e por tenant.
- Política de retenção e exclusão.

### 3.3 Pagamentos
- PSP com tokenização, 3DS quando aplicável, webhooks assinados.
- Ledger imutável, conciliação, estornos, repasses e KYC/KYB.
- Idempotência persistente por chave; nenhuma cobrança antes de aprovação jurídica/fiscal.

### 3.4 Mapas, localização e entregas
- Provedor autorizado com atribuição e geocodificação real.
- Rotas/ETA com SLA; GPS em segundo plano somente com opt-in e kill switch.
- Relay de produção com TLS, autenticação por participante, rate limiting e auditoria.
- Integração com entregadores; nenhum entregador real nesta demo.

### 3.5 Notificações, arquivos e IA
- Push/e-mail/SMS com consentimento e preferências.
- Storage de imagens com moderação, licenças, CDN e remoção.
- IA de visão/voz/LLM somente com provedor autorizado; nunca apresentar simulação como real.
- Avaliação de viés, custos, quotas e retenção de prompts.

### 3.6 Observabilidade e segurança
- Logs estruturados, métricas, tracing, alertas e SLOs.
- Auditoria imutável, gestão de segredos, SAST/DAST, dependabot e resposta a incidentes.
- Backup/restauração testados; plano de continuidade.

## 4. Dívidas funcionais a resolver na V4

| Item | Estado atual | Ação V4 |
|---|---|---|
| Sacola | Ledger próprio de pedido demo | Unificar com `Booking`/`Order` e `PaymentProvider` |
| DuChef Agora | Simulação de aceite + wizard | Criar entidade de solicitação imediata e lifecycle real |
| Eventos/Equipes | Propostas por profissional via domínio | Consolidar contrato de equipe, tarefas e equipamentos |
| Benefícios | Pontos/cupons locais | Ledger de fidelidade e regras de expiração no backend |
| Pro/Admin | Acesso direto demonstrativo | Guards de rota + RBAC real |
| Chat | Participantes validados no app | Backend com RLS, moderação e anexos |
| Busca/Listas | ScrollView com volume demo | Virtualização, paginação server-side, índices |
| IA | Determinística | Provedor real com privacidade e avaliação |
| Acessibilidade | Labels básicos | Auditoria WCAG completa |
| Nativo | iOS validado no Simulador/Expo Go; Android só bundle | Builds assinados e testes em aparelhos |

## 5. Plano de migração recomendado

1. **Contratos e staging**: implementar `apiProviders` atrás das interfaces atuais; ativar em staging com dados sintéticos.
2. **Auth + RLS**: primeiro backend somente leitura, depois escrita, com testes por papel.
3. **Booking e pagamento**: migrar uma jornada por vez (criar → aceitar → pagar → executar → concluir), mantendo idempotência e ledger.
4. **Chat e suporte**: backend com RLS e anexos moderados.
5. **Live**: relay de produção com opt-in, retenção e auditoria; mapas reais.
6. **Sacola/Agora**: unificar ao domínio de pedidos.
7. **Notificações e IA**: habilitar por feature flag.
8. **Observabilidade e segurança**: gates obrigatórios antes de produção.
9. **Migração de dados**: remover seeds demo do ambiente real e documentar consentimentos.

## 6. Critérios de saída para a primeira integração real

- [ ] Auth real e guards de rota; nenhum papel local como segurança.
- [ ] RLS aplicada e testada em todas as tabelas privadas.
- [ ] Pagamento sandbox com idempotência, webhook e conciliação.
- [ ] Nenhum dado sintético em produção; seeds separados por ambiente.
- [ ] Live com tokens por participante, TLS, rate limit e retenção comprovada.
- [ ] Observabilidade mínima: logs, métricas, alertas e auditoria.
- [ ] Backup/restauração testados; segredos em cofre.
- [ ] Revisão jurídica de termos, privacidade, cancelamentos e reembolsos.
- [ ] Testes de contrato entre app e API; E2E em staging.
- [ ] Acessibilidade e performance revisadas para os volumes reais.

## 7. Riscos e mitigação

| Risco | Impacto | Mitigação |
|---|---|---|
| RLS incompleta | Vazamento entre usuários | Políticas por entidade + testes automatizados por papel |
| Papel local tratado como auth | Escalada de privilégio | Autorização sempre no backend |
| Divergência de preço | Disputa financeira | Ledger imutável + conciliação + centavos |
| Mapas/ETA imprecisos | Experiência ruim | Provedor com SLA e fallback explícito |
| Dados demo em produção | Privacidade/qualidade | Seeds por ambiente + reset e validação |
| IA sem governança | Viés/privacidade | Provedor autorizado, retenção e avaliação |

## 8. Conclusão

A V3.5 é uma base demonstrativa madura e agora auditada. A V4 pode começar com segurança pelas camadas de identidade, banco/RLS e providers — sem reconstruir a UI. Nenhuma integração real foi conectada neste Quality Gate.
