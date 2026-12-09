# Demo Center — 47 cenários

Catálogo único em `app/demo-center.tsx`. A suíte `quality-gate-scenarios.spec.ts` abre cada cenário individualmente e valida que a rota resolve e não há erro de aplicação.

## Distribuição

| Grupo | Quantidade |
|---|---:|
| Cliente | 23 |
| Profissional | 9 |
| Administração | 8 |
| Ao vivo | 7 |
| **Total** | **47** |

## Preservação

- Os **42 cenários certificados da V3.5** foram preservados (incluindo “Pagamento aprovado”).
- Foram adicionados **5** cenários V4:
  1. **Estoque e fichas técnicas** → `/pro-inventory`
  2. **Empresas e centros de custo** → `/admin?module=companies`
  3. **Campanhas de marketing** → `/admin?module=marketing`
  4. **Painel do entregador** → `/courier`
  5. **Dados e migração** → `/admin?module=data_migration`

## O que cada jornada demonstra

- Cliente: home, busca, chef, experiência, reserva, sacola, acompanhamento, Live, família, benefícios, eventos/empresas, ajuda e perfil.
- Profissional: hoje, agenda, serviços, propostas, cozinha, mensagens, carteira, perfil e estoque.
- Administração: dashboard, pedidos, financeiro, repasses, cupons, moderação, empresas, campanhas, auditoria, segurança e migração.
- Ao vivo: chef a caminho, entrega, atraso, perda de conexão, reconexão, ausência e entrega concluída.

## Evidência

- `e2e/quality-gate-scenarios.spec.ts`
- `docs/complete-experience-v3-5/quality-gate/scenario-results.json`
- Screenshots por cenário quando aplicável.
