# DuChef V3.5 — Complete Experience 360

> **Seu chef, do seu jeito.**
> Aplicativo demonstrativo DuChef em React Native + Expo Router + TypeScript, com jornadas completas de Cliente, Profissional, Administrador e Central de Demonstração.

**Branch desta entrega:** `feature/duchef-v3-5-complete-experience`
**Base certificada:** V3 `4ca8dc2` (PR #3 preservado)
**Documentação completa:** [`docs/complete-experience-v3-5/`](./docs/complete-experience-v3-5/)

---

## Destaques da V3.5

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
cd ~/Downloads/DuChef-V3.5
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
