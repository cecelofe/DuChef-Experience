# Arquitetura, Regras de Negócio e Funcionalidades — DuChef V2.2

**Versão de referência:** Tag `duchef-v2.2-demo-certified` (`9fc3f5f467678f257cb8cfe71d563e9b43beb902`)

---

## 1. Stack e Estrutura de Pastas

- **Framework:** React Native `0.88.1` · React `19.3.0` · Expo SDK `~58.1.0` · Expo Router `~58.0.33`
- **Linguagem:** TypeScript `~6.0.3` (`strict` via `npm run typecheck`)
- **Persistência local:** `@react-native-async-storage/async-storage` `2.2.0` (chave `@duchef_v2_2_certified`, com migração automática de estados legados em `migratePersistedState`)
- **Qualidade & Testes:** ESLint `^9.39.5` (`eslint-config-expo`), `tsx` (`src/__tests__/run-tests.ts`), Playwright `^1.65.1` (`e2e/duchef.spec.ts`)

### Organização do Código
- `app/`: rotas baseadas em arquivos (Expo Router) para Entrada (`index.tsx`), Onboarding (`onboarding.tsx`), Cliente (`client/*`), Profissional (`pro/*`), Admin (`admin/index.tsx`), Perfil do Chef (`chef/[id].tsx`), Contratação (`booking/new.tsx`), Acompanhamento (`booking/[id].tsx`), Chat (`chat/[id].tsx`), Recomendador IA (`find-chef.tsx`) e Experiência (`experience/[id].tsx`).
- `src/types/duchef.ts`: contratos TypeScript centrais (`Chef`, `Booking`, `QuoteProposal`, `Conversation`, `WalletTransaction`, `ProSettings`, `PlatformSettings`, `AdminPayout`).
- `src/services/pricing.ts`: motor financeiro único em **centavos inteiros** (`toCents`, `fromCents`), cálculo de checkout (`calculateBookingPrice`), recomposição de proposta negociada (`buildNegotiatedProposalPricing`), validação de cupons (`validateCoupon`) e margem do profissional (`calculateChefMargin`).
- `src/services/bookingRules.ts`: regras de criação e aceite (`validateBookingCreation`, `validateProposalAcceptance`), transições de status (`validateStatusTransition`, `canTransitionBookingStatus`), detecção de sobreposição de agenda (`hasScheduleConflict`, `isDuplicateClientBooking`) e geração de códigos únicos (`DC-AAAA-NNN`, `ORC-AAAA-NNN`).
- `src/services/domainStore.ts`: mutadores puros e idempotentes de estado (`applyCreateBooking`, `applyConfirmDietaryRestrictions`, `applyUpdateBookingStatus`, `applyConfirmSimulatedPayment`, `applyCancelBooking`, `applyUpdateProposalStatus`, `applyAcceptProposal`, `applySimulatedWithdrawal`, `applyMarkPayoutPaid`) + verificador de invariantes `verifyLedgerConsistency`.
- `src/services/aiEngine.ts`: recomendador (`matchChefsForRequest`) integrado ao motor de preços e agenda, e assistente operacional Pro (`generateProAIResponse`).
- `src/utils/dates.ts`: datas relativas ao calendário atual, validação estrita de hora `HH:MM` (`isValidTimeHHMM`), cálculo de deslocamento (`computeTravelMinutes`), janela de serviço (`computeServiceScheduleWindow`) e colisão de intervalos (`scheduleWindowsOverlap`).
- `src/store/DuChefContext.tsx`: contexto React conectado ao `domainStore.ts` com `stateRef.current` + `commitState` síncrono contra chamadas concorrentes.
- `src/data/`: base demonstrativa realista (`chefs.ts`, `dishes.ts`, `experiences.ts`, `categories.ts`, `reviews.ts`, `photos.ts`, `seed.ts`).

---

## 2. Regras de Negócio Certificadas (V2.2)

1. **Precificação única e centavos exatos:** o recomendador IA, o fluxo de contratação e o checkout calculam honorários, insumos, deslocamento, adicionais, taxa de serviço, cupom e comissão líquida em centavos inteiros.
2. **Preservação integral de propostas aceitas:** ao aceitar uma proposta comercial (`applyAcceptProposal`), o sistema preserva exatamente `estimatedTotalCents`, cardápio (`menuId`, `menuTitle`), quantidade de convidados, responsável pelos ingredientes, extras, alergias e observações alimentares.
3. **Imutabilidade pós-aceite:** propostas com `status === 'aceita'` não podem ter valor, condições ou status alterados posteriormente (`applyUpdateProposalStatus`).
4. **Revalidação completa no aceite:** toda proposta passa por `validateProposalAcceptance` no momento do aceite (aprovação ativa do profissional, data aberta, horário `HH:MM` válido, capacidade `minGuests..maxGuests`, endereço válido e ausência de conflito de janela).
5. **Janela de serviço e bloqueio de sobreposição:** cada atendimento reserva `60 min` de preparo prévio + duração do cardápio + tempo de deslocamento ida/volta (`20–60 min` conforme distância). Dois eventos ativos do mesmo chef na mesma data não podem sobrepor suas janelas bloqueadas.
6. **Pagamento simulado obrigatório antes do preparo:** `validateStatusTransition` bloqueia transições para `preparo`, `a_caminho`, `em_andamento` e `concluido` enquanto `paymentStatus !== 'simulado_pago'`.
7. **Confirmação alimentar explícita antes do pagamento:** quando o cliente informa alergias/restrições não verificadas no perfil do chef (`dietaryConfirmationRequired = true`), o pagamento simulado fica bloqueado até confirmação explícita do profissional (`applyConfirmDietaryRestrictions`).
8. **Idempotência síncrona e consistência contábil:** ações financeiras e transições leem e atualizam `stateRef.current` de forma síncrona via funções puras em `domainStore.ts`; chamadas repetidas ou simultâneas não geram pagamentos, repasses, estornos ou saques duplicados, garantindo `verifyLedgerConsistency(state).ok === true`.
9. **Validação estrita de entradas:** horários fora de `00:00..23:59`, convidados não inteiros/<=0 e valores monetários `NaN`/`Infinity`/negativos são rejeitados.

---

## 3. Funcionalidades Existentes por Perfil

- **Cliente (`/client/*`, `/find-chef`, `/chef/[id]`, `/booking/*`, `/chat/[id]`):**
  - Troca de localização demonstrativa, busca por texto/categoria/filtros, favoritos, comparador de até 3 profissionais e mapa/lista.
  - Recomendador inteligente (linguagem natural e questionário guiado) diferenciando match exato vs alternativas.
  - Perfil completo do chef com cardápios, pratos clicáveis, disponibilidade e solicitação de orçamento com seleção de restrições alimentares.
  - Contratação em 4 etapas com cupons, seleção de restrições, janela de atendimento, pagamento simulado pós-aprovação, rastreamento por etapas, cancelamento com estorno simulado e avaliação.
  - Chat com envio de texto, foto demo, cardápio, orçamento e áudio simulado.
- **Profissional / DuChef Pro (`/pro/*`):**
  - Dashboard **Hoje** com ganhos do mês, saldo disponível/a liberar, próximo atendimento e solicitações pendentes.
  - **Agenda & Disponibilidade** com abertura/bloqueio de datas, janelas de serviço, confirmação de restrições alimentares e avanço controlado de etapas (`Aceitar`, `Iniciar preparo` apenas após pagamento simulado, `Sair p/ local`, `Iniciar serviço`, `Concluir`).
  - **Serviços** com CRUD de cardápios e pratos, criação de propostas comerciais com restrições atendidas, lista de compras, calculadora de margem e assistente IA Pro.
  - **Perfil Pro** com carteira demonstrativa, extrato de créditos/saques/estornos, solicitação de saque simulado e planos.
- **Administrador (`/admin`):**
  - Visão geral com GMV, comissões, profissionais ativos e pendências; abas de Clientes, Profissionais (aprovação/curadoria), Verificações, Financeiro (liquidação de repasses demonstrativos), Categorias, Cupons, Avaliações, Suporte, Denúncias, Disputas e Configurações da plataforma.
