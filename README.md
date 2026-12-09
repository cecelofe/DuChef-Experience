# DuChef V4 — Offline Complete Admin & SQL Migration Ready

> **Seu chef, do seu jeito.**
> Aplicativo demonstrativo DuChef em React Native + Expo Router + TypeScript, com jornadas completas de Cliente, Profissional, Administrador, Entregador e Central de Demonstração.

**Branch da missão V4.1:** `feature/duchef-v4-1-premium-multiplatform`
**Documentação V4.1:** [`docs/v4-1-premium-multiplatform/`](./docs/v4-1-premium-multiplatform/)
**Branch QA preservada:** `quality/duchef-v4-final-integrity`
**Branch base:** `feature/duchef-v4-offline-admin-sql`
**Documentação QA:** [`docs/v4-final-integrity/`](./docs/v4-final-integrity/)
**Branch V4 original:** `feature/duchef-v4-offline-admin-sql`
**Base aprovada:** `quality/duchef-v3-5-final-gate` @ `60473ff` (PR #5 preservado)
**Documentação V4:** [`docs/v4-offline-complete/`](./docs/v4-offline-complete/)
**Pacote SQL:** [`database/`](./database/)

---

## Missão 10 — Premium Multiplatform (checkpoint)

- Seis telas fundamentais redesenhadas: Entrada, Home, Explorar, Perfil do chef, Navegação e Dashboard Admin.
- iOS com NativeTabs, SF Symbols e Liquid Glass nativo; Android com Material 3 codificado; Web com sidebar/tab bar premium.
- Checkpoint visual aguardando aprovação do proprietário antes de replicar às demais páginas.

## Missão 09 — Final Integrity

- Exportação SHA-256, UUID v5, manifesto de rejeições e snapshot local validado.
- RLS endurecida (recursão de empresas, aprovação de chef, financeiro, entregador encerrado).
- Round-trip PostgreSQL 15/16/17, backup/restore e documentação em `docs/v4-final-integrity/`.

## Destaques da V4

- **Admin com 29 módulos**, incluindo Pedidos, Entregadores, Eventos & Equipes, Empresas, Catálogo, Campanhas e Dados & Migração.
- **Dashboard executivo derivado** com filtros de período/cidade/modalidade, GMV, ticket médio, cancelamentos e gráficos.
- **Persistência local tipada** (`DemoDataContext`) para famílias, empresas, eventos, equipes, campanhas, vales, fidelidade, estoque, receitas, sacola, chamados, entregadores, settings e auditoria.
- **Pacote PostgreSQL/Supabase** com 13 migrações, 92 tabelas, 95 políticas RLS, 9 views, funções/triggers, seeds e testes — executado em PostgreSQL 17.6 descartável local.
- **Exportação JSON/CSV/SQL** com UUID determinístico, validação, dry-run e histórico local; SQL importado com sucesso em banco limpo.
- **Painel do entregador** com aceite, retirada, rota, PIN e ganhos demo.
- **Estoque & fichas técnicas do Pro** com lotes, validade, custos e lista de compras.
- **47 cenários** no Demo Center (42 preservados + 5 novos).
- **24 testes de domínio** e **32 testes E2E**; 36 rotas × 3 viewports sem overflow.

> Nenhum banco remoto, Supabase Cloud, PSP ou API externa está conectado. Nenhum dado real é usado. O SQL foi executado apenas em container descartável local.

---

## Destaques históricos da V3.5

- **Design System centralizado**: tokens de cor/tipografia/espaçamento/breakpoints, `useResponsive`, `ScreenScroll`, `PageHeader`, `ResponsiveGrid`, `SectionCard`, `StatTile`, `TwoColumn`.
- **Responsividade real**: tabs laterais no desktop, grids 1–4 colunas, rail de filtros, checkout com resumo lateral e matriz E2E de 320 px a 1920 px sem overflow horizontal.
- **Iconografia semântica gastronômica**: catálogo com 9 SVGs originais + mapeamentos consistentes; 36 categorias mapeadas.
- **Home marketplace**: pedidos ativos, categorias, ofertas, recomendados, próximos, experiências, contratar novamente e atalhos de jornadas.
- **Explorar completo**: busca com histórico/sugestões, cidade, distância, preço, avaliação, capacidade, restrições, disponibilidade, favoritos, ordenação, comparação, lista/mapa e paginação.
- **Perfil do chef com abas** (Sobre, Cardápios & pratos, Avaliações, Políticas), portfólio com adição à sacola e compartilhamento.
- **Sacola e checkout demo** com itens, quantidades, entrega/retirada, agendamento, cupom, taxas em centavos, pagamento simulado e histórico.
- **Demo Center com 42 cenários**, troca de perfil, simulação de rede e reset seguro.
- **DuChef Agora**, **Eventos & Equipes**, **Empresas**, **Família/Chef fixo** e **Benefícios**.
- **Modo Cozinha** com etapas, timers simultâneos, checklist de segurança alimentar e voz demonstrativa.
- **Admin 360** com 22 módulos em 6 grupos e RBAC simulado.
- **DuChef Live corrigido**: GPS real não exibe âncoras ilustrativas como posição real, validação de coordenadas, relay opcional com tokens separados, proteção contra sobrescrita e retenção.
- **Providers tipados** (`Auth`, `Payment`, `Map`, `Location`, `Realtime`, `Notification`, `Storage`, `AI`, `Data`) prontos para integração real.
- **Dados sintéticos determinísticos**: 150 chefs (138 aprovados), 540 pratos, 180 cardápios, 80 experiências, 36 categorias, 802 avaliações, 303 reservas (126 entregas), 150 propostas, 100 conversas, 50 cupons, 108 repasses, 50 chamados, 25 disputas, 40 recorrências, 25 empresas, 40 eventos e 30 equipes.

---

## Como executar

```bash
cd ~/Downloads/DuChef-V4-Offline
npm install

npm run web        # desenvolvimento web
npm start          # Metro
npm run ios        # simulador iOS (se toolchain disponível)
npm run android    # emulador Android (se toolchain disponível)
```

### Validação

```bash
npm run typecheck
npm run lint
npm test
npx expo export --platform web
npx playwright test
```

### Portas

- Metro/Expo: `8081`
- E2E web: `8090`
- Relay DuChef Live opcional: `8091`

### Relay opcional

```bash
node server/duchef-live-relay.mjs
EXPO_PUBLIC_DUCHEF_LIVE_RELAY=http://127.0.0.1:8091 npx expo start --web
```

Sem a variável, o app permanece local e informa que o relay não está configurado.

### Providers reais

O padrão é `demo`. `EXPO_PUBLIC_DUCHEF_PROVIDER=api` seleciona os contratos reais, que falham explicitamente nesta entrega porque nenhum backend está conectado.

---

## Limites do ambiente demonstrativo

- Nenhum pagamento, saque, repasse ou cobrança real.
- Nenhum banco de produção, RLS efetiva ou autenticação real.
- Nenhum dado pessoal/documento real; endereços e nomes são sintéticos.
- Mapas são ilustrativos; GPS real exige autorização em primeiro plano e dispositivo compatível.
- QR Code, análise de imagens, voz e PDF são demonstrativos e identificados como tal.
- Nenhuma alegação de conformidade jurídica integral.

---

## Histórico de versões

- `duchef-v2.2-demo-certified` — V2.2 certificada.
- `feature/duchef-v3-smart-marketplace-360` — V3 (`4ca8dc2`, PR #3 aberto).
- `feature/duchef-v3-5-complete-experience` — V3.5 (esta entrega).

## Documentação

- [Progresso](./docs/complete-experience-v3-5/PROGRESSO.md)
- [Auditoria inicial](./docs/complete-experience-v3-5/AUDITORIA_INICIAL.md)
- [Arquitetura](./docs/complete-experience-v3-5/ARQUITETURA.md)
- [Design System](./docs/complete-experience-v3-5/DESIGN_SYSTEM.md)
- [Catálogo de demos](./docs/complete-experience-v3-5/CATALOGO_DEMOS.md)
- [Relatório de testes](./docs/complete-experience-v3-5/RELATORIO_DE_TESTES.md)
- [Relatório final](./docs/complete-experience-v3-5/RELATORIO_FINAL.md)
- [Quality Gate final](./docs/complete-experience-v3-5/QUALITY_GATE_V35.md)
- [Prontidão para dados reais](./docs/complete-experience-v3-5/RELATORIO_PRONTIDAO_DADOS_REAIS.md)
