# Apresentação Demonstrativa — DuChef V2.2 (Certificada)

- **Tag Git certificada:** `duchef-v2.2-demo-certified`
- **SHA do código certificado:** `9fc3f5f467678f257cb8cfe71d563e9b43beb902`
- **Branch / PR:** `feature/duchef-v2-1-quality-experience` · PR `#2` (`OPEN`, aguardando autorização de merge)
- **Classificação:** **GO — Aprovado para demonstração em iOS, Android e Web**
- **Relatório completo de certificação:** [`RELATORIO_FINAL.md`](../quality-v2-2/RELATORIO_FINAL.md)

---

## 1. Acesso Rápido à Demonstração Local

- **Preview Web interativo (local):** `http://localhost:8086`
  - Cliente: `http://localhost:8086/client`
  - Recomendador IA: `http://localhost:8086/find-chef`
  - Profissional (DuChef Pro): `http://localhost:8086/pro`
  - Administrativo: `http://localhost:8086/admin`
- **Celulares físicos (iPhone e Android via Expo Go):** siga o passo a passo em [`GUIA_CELULARES_FISICOS.md`](./GUIA_CELULARES_FISICOS.md).

---

## 2. Roteiro Guiado para Aprovação Visual (5 minutos)

1. **Entrada e Descoberta (Cliente — `/`, `/client`, `/client/explore`):**
   - Selecionar perfil Cliente, alternar bairro demonstrativo no cabeçalho (`Jardins, São Paulo` -> `Leblon, Rio de Janeiro`) e observar o catálogo com `27` profissionais aprovados e busca/filtros rápidos.
2. **Recomendador Inteligente (`/find-chef`):**
   - Testar descrição em linguagem natural ou modo guiado; observar diferenciação entre correspondências exatas e alternativas, cálculo unificado com o checkout e aviso explícito quando restrições alimentares exigem confirmação do profissional.
3. **Contratação e Travas de Segurança (`/chef/chef-1` -> `/booking/new` -> `/booking/[id]`):**
   - Selecionar data, horário (visualizando a janela de serviço com preparo de `60 min` + deslocamento), escolher cardápio e marcar uma restrição como `Sem Glúten`.
   - Confirmar que a solicitação nasce como `Solicitação enviada` (nunca pré-confirmada), exigir o aceite do chef e a **confirmação explícita das restrições** antes de liberar o pagamento simulado.
4. **Propostas Negociadas & Agenda Pro (`/client/bookings`, `/pro/agenda`):**
   - Aceitar uma proposta comercial preservando integralmente o valor negociado, cardápio e restrições; conferir em `/pro/agenda` que `Iniciar preparo` só é liberado após o pagamento simulado confirmado e que horários sobrepostos são bloqueados.
5. **Visão Executiva Admin (`/admin`):**
   - Conferir GMV demonstrativo, comissões, repasses pendentes sincronizados e integridade entre cliente, profissional e financeiro.

---

## 3. Acervo de Vídeos & Screenshots Nativos

### Vídeos Demonstrativos (MP4)

| Plataforma | Jornada | Arquivo | Tamanho |
|---|---|---|---|
| **iOS Simulator (`iPhone 18 Pro`)** | Cliente (Home -> Explorar -> Encontrar Chef -> Perfil -> Wizard -> Reservas) | [`demo-ios-cliente.mp4`](../quality-v2-2/demo-ios-cliente.mp4) | `16 MB` |
| **iOS Simulator (`iPhone 18 Pro`)** | Profissional & Admin (Hoje -> Agenda -> Serviços -> Admin) | [`demo-ios-chef.mp4`](../quality-v2-2/demo-ios-chef.mp4) | `2.4 MB` |
| **Android Emulator (`DuChef_API36`)** | Jornadas integradas (Cliente -> Perfil -> Wizard -> Pro -> Agenda -> Admin) | [`demo-android-jornadas.mp4`](../quality-v2-2/demo-android-jornadas.mp4) | `1.7 MB` |

### Screenshots Nativas iOS (`docs/quality-v2-2/screenshots-ios/`)

- [`01-client-home.png`](../quality-v2-2/screenshots-ios/01-client-home.png) · Home do Cliente
- [`02-explore.png`](../quality-v2-2/screenshots-ios/02-explore.png) · Catálogo e Filtros
- [`03-find-chef.png`](../quality-v2-2/screenshots-ios/03-find-chef.png) · Recomendador IA
- [`04-chef-profile.png`](../quality-v2-2/screenshots-ios/04-chef-profile.png) · Perfil do Chef
- [`05-booking-wizard.png`](../quality-v2-2/screenshots-ios/05-booking-wizard.png) · Fluxo de Contratação (janela de serviço)
- [`06-client-bookings.png`](../quality-v2-2/screenshots-ios/06-client-bookings.png) · Minhas Reservas & Orçamentos
- [`07-pro-today.png`](../quality-v2-2/screenshots-ios/07-pro-today.png) · DuChef Pro — Hoje
- [`08-pro-agenda.png`](../quality-v2-2/screenshots-ios/08-pro-agenda.png) · DuChef Pro — Agenda & Trava de Preparo
- [`09-admin-overview.png`](../quality-v2-2/screenshots-ios/09-admin-overview.png) · Painel Administrativo
- [`10-chat-thread.png`](../quality-v2-2/screenshots-ios/10-chat-thread.png) · Chat com Cardápio e Propostas

### Screenshots Nativas Android (`docs/quality-v2-2/screenshots-android/`)

- [`01-client-home.png`](../quality-v2-2/screenshots-android/01-client-home.png) · Home do Cliente (safe area inferior ajustada)
- [`01b-client-home-scrolled.png`](../quality-v2-2/screenshots-android/01b-client-home-scrolled.png) · Scroll e cartões compactos sem colisão
- [`02-explore.png`](../quality-v2-2/screenshots-android/02-explore.png) · Catálogo Explorar
- [`03-find-chef.png`](../quality-v2-2/screenshots-android/03-find-chef.png) · Recomendador IA
- [`04-chef-profile.png`](../quality-v2-2/screenshots-android/04-chef-profile.png) · Perfil do Chef
- [`05-booking-wizard.png`](../quality-v2-2/screenshots-android/05-booking-wizard.png) · Fluxo de Contratação
- [`06-client-bookings.png`](../quality-v2-2/screenshots-android/06-client-bookings.png) · Minhas Reservas
- [`07-pro-today.png`](../quality-v2-2/screenshots-android/07-pro-today.png) · DuChef Pro — Hoje
- [`08-pro-agenda.png`](../quality-v2-2/screenshots-android/08-pro-agenda.png) · DuChef Pro — Agenda
- [`09-admin-overview.png`](../quality-v2-2/screenshots-android/09-admin-overview.png) · Painel Administrativo
- [`10-chat-keyboard.png`](../quality-v2-2/screenshots-android/10-chat-keyboard.png) · Chat com Teclado Aberto (`KeyboardAvoidingView`)

### Screenshots Web E2E V2.2 (`docs/quality-v2-2/screenshots-web/`)

- [`01-dietary-payment-gate.png`](../quality-v2-2/screenshots-web/01-dietary-payment-gate.png) · Bloqueio de pagamento antes da confirmação alimentar
- [`02-pro-agenda-payment-guard.png`](../quality-v2-2/screenshots-web/02-pro-agenda-payment-guard.png) · Bloqueio de preparo antes do pagamento simulado
- [`03-paid-and-prep-unlocked.png`](../quality-v2-2/screenshots-web/03-paid-and-prep-unlocked.png) · Pagamento simulado confirmado e preparo liberado
