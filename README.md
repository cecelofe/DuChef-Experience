# DuChef V2 — Clean Experience

> **Seu chef, do seu jeito.**  
> Aplicativo DuChef (React Native, Expo, TypeScript, Expo Router) — branch `main` atualizada com a **V2 (Clean Experience)** (`27bb009`), V1 preservada na tag `backup/v1-2026-12-01` (`3ea593d`) e V2 preservada na tag `backup/v2-2026-12-01`.

### Branches e Tags do Repositório
- `main`: Versão V2 Clean Experience publicada via Pull Request #1 (`27bb009`).
- `backup/v1-2026-12-01`: Snapshot histórico imutável da V1 (`3ea593d`).
- `backup/v2-2026-12-01`: Snapshot histórico imutável da V2 antes dos aprimoramentos da V2.1 (`27bb009`).
- `feature/duchef-v2-1-quality-experience`: Evolução **V2.1 | UX, Quality & Trust** (auditoria, finanças em centavos, fluxo rigoroso de reservas e testes automatizados).

---

## Novidades da V2

- **Design Clean Experience:** fundo branco (`#FFFFFF`), áreas secundárias em cinza suave (`#F6F7F8`), tipografia única `Plus Jakarta Sans` e cor de destaque única em verde moderno (`#166534`), com modo escuro opcional.
- **Nova Identidade Visual da Marca:** símbolo SVG original, logotipos claro/escuro, ícones iOS/Android, splash screen e guia em [`docs/marca/GUIA_DE_MARCA.md`](./docs/marca/GUIA_DE_MARCA.md).
- **Navegação intuitiva em 5 abas (Cliente):** `Início`, `Explorar`, `Reservas`, `Mensagens`, `Perfil`.
- **Contratação simplificada em 4 etapas:** `1. Sua experiência` → `2. Cardápio` → `3. Revisão` → `4. Confirmação`.
- **Encontrar meu chef:** busca natural (*"Quero um churrasqueiro para 15 pessoas no domingo."*) e modo guiado por 4 perguntas curtas com resultados visuais.
- **DuChef Pro enxuto:** `Hoje` (foco operacional), `Agenda`, `Serviços` (menu contextual com cardápios, preços, propostas, compras, margem e assistente), `Mensagens` e `Perfil`.
- **Admin SaaS Web:** 15 módulos organizados em layout limpo com busca, filtros, verificação de chefs, financeiro, comissões, repasses demonstrativos, cupons, suporte, denúncias e disputas.
- **Base demonstrativa expandida:** 30 chefs, 60 pratos, 20 experiências, 15 categorias, 52 avaliações, 21 reservas, 15 conversas, 12 propostas comerciais e 3 planos profissionais.

---

## Como executar

```bash
cd ~/Downloads/DuChef-V2
npm install

# Web (navegador)
npm run web

# iOS Simulator / Android / Expo Go
npm run ios
npm run android
npm start
```

### Validação técnica
```bash
npm run typecheck
npm run lint
npm test
npx expo export --platform web
```

---

## Documentação e Comparativo

- **Guia da Marca & Ativos:** [`docs/marca/GUIA_DE_MARCA.md`](./docs/marca/GUIA_DE_MARCA.md)
- **Comparativo V1 vs V2 (com screenshots):** [`docs/comparativo-v1-v2/COMPARATIVO_V1_V2.md`](./docs/comparativo-v1-v2/COMPARATIVO_V1_V2.md)
- **Relatório Final da V2:** [`RELATORIO_FINAL_V2.md`](./RELATORIO_FINAL_V2.md)
