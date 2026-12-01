# Comparativo Técnico & Visual — DuChef V1 vs DuChef V2 (Clean Experience)

**Data:** 01/12/2026  
**Branch V1 (preservada):** `main` (`~/Downloads/DuChef-Experience`, tag `backup/v1-2026-12-01`)  
**Branch V2 (nova):** `feature/duchef-v2-clean-experience` (`~/Downloads/DuChef-V2`)

---

## 1. Resumo da Transformação

A V1 entregou uma vitrine completa e rica em dados, porém com alta densidade visual (verde escuro, dourado, gradientes e múltiplos selos simultâneos). A **V2 (Clean Experience)** foi reconstruída do zero com foco em clareza imediata, inspirada em Airbnb, Uber, iFood e Apple.

| Dimensão | DuChef V1 (`main`) | DuChef V2 (`Clean Experience`) |
| :--- | :--- | :--- |
| **Estética dominante** | Verde floresta escuro + dourado + gradientes sobre fotos | Fundo branco (`#FFFFFF`), cinza claro (`#F6F7F8`), destaque único em verde moderno (`#166534`) |
| **Pergunta inicial da Home** | Saudação + múltiplos carrosséis + banners promocionais | Direta: *"O que você gostaria de contratar?"* |
| **Categorias na Home** | 13 categorias misturadas na mesma rolagem | 7 categorias principais objetivas (`Chef em casa`, `Churrasqueiro`, `Festas e eventos`, `Jantar romântico`, `Refeições da semana`, `Confeitaria`, `Outros serviços`) |
| **Card do Chef (Explorar)** | Foto + avatar sobreposto + 2 badges + tags + botão extra | Apenas 7 pontos essenciais: Foto, Nome, Especialidade, Avaliação, Distância, Preço inicial e Favorito |
| **Abas do Cliente (5)** | Início, Explorar, **DuChef AI**, Mensagens, Perfil | Início, Explorar, **Reservas**, Mensagens, Perfil |
| **Inteligência / Matchmaking** | Aba própria de chat longo (`DuChef AI`) | Integrada à busca via **"Encontrar meu chef"** (`/find-chef`) com resultados visuais |
| **Etapas de Contratação** | 15 etapas distribuídas em 5 telas do wizard + tracker | **4 etapas simples:** 1. Sua experiência -> 2. Cardápio -> 3. Revisão -> 4. Confirmação |
| **Abas DuChef Pro (5)** | Dashboard, Agenda, Gestão, Chef AI, Clientes | **Hoje**, Agenda, Serviços (menu contextual), Mensagens, Perfil |
| **Painel Admin** | Tema verde-dourado com cards estilizados | **SaaS Web limpo** (sidebar clara, 15 módulos, tabelas legíveis com busca e filtros) |
| **Base Demonstrativa** | 22 chefs, 44 pratos, 16 experiências, 13 categorias, 34 avaliações, 12 reservas, 10 conversas | **30 chefs**, **60 pratos**, **20 experiências**, **15 categorias**, **52 avaliações**, **21 reservas**, **15 conversas**, **12 propostas**, **3 planos** |

---

## 2. Comparativo Visual (Screenshots)

### Tela Inicial / Entrada
- **V1:** [`v1/01-demo-hub.png`](./v1/01-demo-hub.png) (hero fotográfico escuro com gradientes e métricas)
- **V2:** [`v2/01-entry-hub.png`](./v2/01-entry-hub.png) (tela branca limpa com 3 acessos diretos)

### Página Inicial do Cliente
- **V1:** [`v1/02-client-home.png`](./v1/02-client-home.png)
- **V2 (Mobile 390px):** [`v2/02-client-home-mobile.png`](./v2/02-client-home-mobile.png)
- **V2 (Desktop/Tablet):** [`v2/02-client-home.png`](./v2/02-client-home.png)

### Descoberta, Mapa & Encontrar meu Chef
- **V1 (Mapa):** [`v1/03-explore-map.png`](./v1/03-explore-map.png)
- **V2 (Lista):** [`v2/04-explorar-lista.png`](./v2/04-explorar-lista.png)
- **V2 (Mapa claro):** [`v2/05-explorar-mapa.png`](./v2/05-explorar-mapa.png)
- **V2 (Encontrar meu chef):** [`v2/03-encontrar-meu-chef.png`](./v2/03-encontrar-meu-chef.png)

### Perfil do Chef & Contratação
- **V1 (Perfil):** [`v1/04-chef-profile.png`](./v1/04-chef-profile.png) | **V2 (Perfil):** [`v2/06-perfil-chef.png`](./v2/06-perfil-chef.png)
- **V1 (Tracker):** [`v1/05-booking-tracker.png`](./v1/05-booking-tracker.png) | **V2 (Revisão & Confirmação):** [`v2/07-contratacao-revisao.png`](./v2/07-contratacao-revisao.png) e [`v2/08-contratacao-confirmacao.png`](./v2/08-contratacao-confirmacao.png)

### DuChef Pro & Painel Administrativo
- **V1 Pro:** [`v1/07-duchef-pro-dashboard.png`](./v1/07-duchef-pro-dashboard.png) | **V2 Pro ("Hoje"):** [`v2/12-duchef-pro-hoje.png`](./v2/12-duchef-pro-hoje.png)
- **V1 Admin:** [`v1/08-admin-dashboard.png`](./v1/08-admin-dashboard.png) | **V2 Admin SaaS:** [`v2/13-admin-saas.png`](./v2/13-admin-saas.png)

---

## 3. Melhorias de Acessibilidade & Desempenho

- **Tipografia legível em toda a interface:** corpo mínimo de `14–15px` (eliminando textos de `10–11px` da V1) e família única `Plus Jakarta Sans` (reduzindo assets de fontes de `63` para `51` arquivos no bundle web).
- **Bundle Web mais enxuto:** `_common` reduzido de `732 KB` (V1) para `673 KB` (V2), eliminando `expo-linear-gradient` e `react-native-svg` pesados de cards repetidos.
- **Transparência ética na demonstração:** nenhum chef fictício é apresentado como pessoa realmente verificada pela plataforma — perfis trazem rótulo explícito `Perfil demonstrativo`.
- **Acessibilidade:** `accessibilityRole`, `accessibilityLabel` e `accessibilityState` consistentes em botões, chips, cards e alternância de tema claro/escuro com alto contraste (`#111816` sobre `#FFFFFF`).

---

## 4. Funcionalidades Preservadas da V1

Todas as regras de negócio e capacidades funcionais foram preservadas e simplificadas:
- Cálculo detalhado de orçamento (`honorário + ingredientes + extras + taxa - cupom`).
- Validação de cupons (`DUCHEF15`, `BEMVINDO`, `VIP100`, `ROMANTICO20`, `CHURRAS50`).
- Segurança alimentar obrigatória na contratação (alergias, restrições e responsabilidade pelos ingredientes).
- Solicitação e aceitação de orçamentos/propostas comerciais vinculadas ao chat.
- Chat com texto, fotografia, áudio demonstrativo, cardápio, proposta e confirmação de leitura.
- Gestão completa DuChef Pro (Hoje, Agenda, Cardápios, Preços, Lista de Compras, Margem/Custos, Carteira, Planos e Assistente).
- Painel Admin completo com 15 módulos (incluindo Suporte e Repasses demonstrativos adicionados na V2).

---

## 5. Limitações Existentes

- **Ambiente Android / Expo Go:** `adb` / Android SDK não está instalado nesta máquina, e o simulador `iPhone 18 Pro` inicializado não possui `Expo Go` instalado; a validação nativa iOS foi comprovada até a compilação limpa do bundle Hermes iOS (`entry-*.hbc`) e boot do simulador, enquanto a validação interativa ponta a ponta foi executada integralmente no navegador Web (desktop e mobile `390x844`).
- **Google Drive:** Nenhuma conta ou pasta montada do Google Drive estava disponível localmente; os backups da V1 e V2 foram gerados, verificados (`unzip -t` + SHA-256) e preservados localmente em `~/Downloads/DuChef-Backups/`.
