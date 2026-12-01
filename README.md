# DuChef — Experience 360

> **Seu chef. Sua experiência.**  
> Protótipo interativo completo em **React Native, Expo, TypeScript e Expo Router** (iOS, Android e Web) de uma plataforma premium para contratação de chefs particulares, churrasqueiros, cozinheiros residenciais e experiências gastronômicas.

---

## Identidade Visual

- **Paleta autoral:** Verde Floresta Profundo (`#0F2E24`), Dourado Champagne (`#C9A66B`), Branco Marfim (`#FAF8F4`) e Preto Sofisticado (`#0D1210` / `#0E1110`).
- **Tipografia editorial:** `Playfair Display` (títulos e marca) combinada com `Plus Jakarta Sans` (interface e leitura).
- **Modo Claro e Escuro:** Alternância imediata em todo o aplicativo, com persistência local.
- **Emblema vetorial original (`BrandLogo`):** Cloche gastronômica dourada minimalista em SVG.

---

## Como executar localmente

### Pré-requisitos
- Node.js 18+ (testado com Node `v24.21.0`)
- npm 9+
- Para dispositivos nativos: Xcode (iOS Simulator) ou Android Studio (Android Emulator) ou aplicativo **Expo Go**.

### 1. Instalar dependências
```bash
cd ~/Downloads/DuChef-Experience
npm install
```

### 2. Executar demonstração no navegador (Web)
```bash
npm run web
```
Ou gerar a build estática SPA e servir localmente:
```bash
npx expo export --platform web
```

### 3. Executar em iOS ou Android
```bash
# Simulador iOS (macOS com Xcode)
npm run ios

# Emulador Android (com Android SDK/adb configurado)
npm run android

# Expo Go via QR Code
npm start
```

### 4. Validação técnica (TypeScript, Lint e Testes)
```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm test            # suíte automatizada de integridade, precificação e DuChef AI
```

---

## Modo Demonstração (Sem necessidade de cadastro real)

Ao abrir o aplicativo, após a **Splash Screen animada**, o **Demo Hub** permite escolher instantaneamente:

1. **Entrar como Cliente** (ou percorrer o **Onboarding completo** com apresentação, login/cadastro simulado, escolha de perfil, localização e preferências gastronômicas).
2. **Entrar como Chef (DuChef Pro)**.
3. **Entrar como Administrador** (Painel Web & Mobile responsivo).
4. **Restaurar dados da demonstração** — limpa o armazenamento local (`AsyncStorage`) e restaura todos os dados fictícios ao estado original.

### Cupons demonstrativos prontos para teste no checkout
- `DUCHEF15` — 15% OFF (pedido mínimo R$ 400)
- `BEMVINDO` — 10% OFF (pedido mínimo R$ 300)
- `VIP100` — R$ 100 OFF (pedido mínimo R$ 700)
- `ROMANTICO20` — 20% OFF (pedido mínimo R$ 500)
- `CHURRAS50` — R$ 50 OFF (pedido mínimo R$ 600)

---

## Arquitetura do Projeto

```text
DuChef-Experience/
├── app/
│   ├── _layout.tsx                # Fontes, SafeArea, DuChefProvider, ToastOverlay
│   ├── index.tsx                  # Splash animada + Demo Experience Hub
│   ├── onboarding.tsx             # Apresentação, Login/Cadastro demo, Perfil, Local e Preferências
│   ├── (client)/
│   │   ├── _layout.tsx            # Navegação por abas do Cliente (5 abas)
│   │   ├── index.tsx              # Home (saudação, local, busca, banners, categorias, carrosséis)
│   │   ├── explore.tsx            # Lista + Mapa interativo demo + Filtros + Comparação de chefs
│   │   ├── ai.tsx                 # DuChef AI (concierge demonstrativo)
│   │   ├── messages.tsx           # Central de conversas do cliente
│   │   └── profile.tsx            # Reservas, favoritos, notificações, preferências, tema e troca de perfil
│   ├── chef/[id].tsx              # Perfil completo, portfólio, vídeo demo, menus, agenda e avaliações
│   ├── experience/[id].tsx        # Detalhe da experiência gastronômica exclusiva
│   ├── booking/
│   │   ├── new.tsx                # Jornada de contratação (etapas 1 a 13 + cupom + pagamento simulado)
│   │   └── [id].tsx               # Acompanhamento ao vivo (etapa 14) + Avaliação (etapa 15)
│   ├── chat/[id].tsx              # Chat com texto, foto, áudio demo, proposta interativa e cardápio
│   ├── (pro)/
│   │   ├── _layout.tsx            # Navegação por abas DuChef Pro (5 abas)
│   │   ├── index.tsx              # Dashboard financeiro, KPIs, gráfico mensal e propostas
│   │   ├── bookings.tsx           # Calendário interativo, reservas, propostas e histórico
│   │   ├── studio.tsx             # Perfil, serviços, criador de cardápios, compras, carteira e planos
│   │   ├── ai.tsx                 # Assistente Profissional Chef AI + Calculadora de margem/CMV
│   │   └── messages.tsx           # Conversas com clientes
│   └── admin/index.tsx            # Painel Administrativo responsivo (10 módulos)
├── src/
│   ├── theme/tokens.ts            # Design tokens (Light/Dark), tipografia e formatadores BRL/Data
│   ├── types/duchef.ts            # Tipagem completa de domínio
│   ├── data/                      # 22 chefs, 44 pratos, 16 experiências, 13 categorias, 34 avaliações...
│   ├── services/
│   │   ├── pricing.ts             # Orçamento, validação de cupons e cálculo de margem/CMV
│   │   └── aiEngine.ts            # Motor demonstrativo DuChef AI e DuChef Pro AI
│   ├── store/DuChefContext.tsx    # Estado global com persistência em AsyncStorage
│   ├── components/ui/             # BrandLogo, Primitives, ChefCard, Skeletons e Gráficos
│   └── __tests__/run-tests.ts     # Testes automatizados de domínio e integridade referencial
└── docs/screenshots/              # Capturas de tela validadas no navegador
```

---

## Capturas de Tela (Validadas no Navegador)

As capturas das telas principais estão salvas em [`docs/screenshots/`](./docs/screenshots/):
- `01-demo-hub.png` — Modo Demonstração (Seleção Cliente / Chef / Admin)
- `02-client-home.png` — Página Inicial do Cliente
- `03-explore-map.png` — Exploração com Mapa Interativo Demonstrativo
- `04-chef-profile.png` — Perfil Completo do Chef
- `05-booking-tracker.png` — Acompanhamento em Tempo Real e Avaliação
- `06-duchef-ai.png` — Assistente Inteligente DuChef AI
- `07-duchef-pro-dashboard.png` — Dashboard Financeiro DuChef Pro
- `08-admin-dashboard.png` — Painel Administrativo Responsivo

---

## Relatório Técnico

Consulte o arquivo [`RELATORIO_FINAL.md`](./RELATORIO_FINAL.md) para o detalhamento completo do que foi implementado, validado e das limitações conhecidas desta fase demonstrativa.
