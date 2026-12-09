# Dicionário de Dados — V3.5

## Volume atual (determinístico)

| Entidade | Registros | Origem |
|---|---:|---|
| Profissionais (`Chef`) | 150 (138 aprovados) | 30 curados + 120 sintéticos |
| Pratos (`Dish`) | 540 | 300 derivados + 240 extras |
| Cardápios (`ChefMenu`) | 180 | 60 curados + 120 sintéticos |
| Experiências (`Experience`) | 80 | 20 + 60 |
| Categorias (`Category`) | 36 | 15 + 21 |
| Avaliações (`Review`) | 802 | 52 + 750 |
| Reservas (`Booking`) | 303 | 21 + 2 live demo + 280 |
| Entregas | 126 | reservas com `flowKind=entrega` |
| Propostas (`QuoteProposal`) | 150 | 12 + 138 |
| Conversas (`Conversation`) | 100 | 15 + 85 |
| Cupons (`Coupon`) | 50 | 6 + 44 |
| Repasses (`AdminPayout`) | 108 | base + 100 sintéticos |
| Chamados (`SupportTicket`) | 50 | 5 + 45 |
| Disputas (`AdminDispute`) | 25 | 3 + 22 |
| Recorrências (`RecurringPlan`) | 40 | 1 + 39 |
| Clientes (`AdminClient`) | 40 | 15 + 25 |
| Empresas sintéticas | 25 | `SYNTHETIC_COMPANIES` |
| Eventos sintéticos | 40 | `SYNTHETIC_EVENTS` |
| Equipes sintéticas | 30 | `SYNTHETIC_TEAMS` |

## Entidades principais

### Chef
`id, name, specialty, bio, avatar, coverImage, city, neighborhood, distanceKm, mapX, mapY, demoCurated, approvalStatus, rating, reviewCount, yearsExperience, completedEvents, responseTime, availableToday, recommended, startingPrice, maxGuests, verifiedDietaryTags, ingredientPolicy, categories[], specialties[], languages[], credentials[], availableDates[], menus[], services[]`.

Regra: todo perfil possui credencial contendo “demonstrativo”; `demoCurated` nunca representa verificação real.

### ChefMenu
`id, title, subtitle, pricePerGuest, minGuests, courses[], dietaryTags[], durationHours, ingredientsSummary?, crossContaminationRisks?, storageInstructions?`.

### Booking
- Identidade: `id, code (DC-AAAA-NNN), chefId, clientName, menuId, proposalId?`.
- Tempo: `date, time, endTime, durationHours, prepMinutes, travelMinutes`.
- Fluxo: `flowKind (presencial|entrega), modalityId, status, paymentStatus`.
- Alimentação: `allergies[], dietaryConfirmationRequired, dietaryConfirmedByChef, foodSafety`.
- Entrega: `deliveryDetails { fulfillmentMode, recipientName, instructions, deliveryFeeCents, radiusKm, attempts[] }`, `deliveryCode`.
- Presencial: `arrivalCode`, `checkInOut`, `trustedContact`.
- Financeiro (todos em BRL e centavos): `baseSubtotal, ingredientsCost, travelFee, deliveryFee, addonsTotal, extraExpensesTotal, tipAmount, platformFee, platformCommission, discountAmount, totalPrice, chefNetPayout` + sufixo `Cents`.

Invariantes: `platformCommissionCents + chefNetPayoutCents = bruto`; códigos únicos; agenda sem sobreposição; execução só com `paymentStatus = simulado_pago`; valores ≥ 0.

### QuoteProposal
`id, code (ORC-AAAA-NNN), chefId, clientName, serviceType, menuId?, menuTitle?, durationHours?, date, time, guests, address, dietaryNotes, allergies[], ingredientProvider, addons[], estimatedTotal(Cents), chefNote, status (solicitado|enviada|aceita|recusada), acceptedBookingId?, acceptedAt?, createdAt`.

Regra: proposta aceita preserva o valor negociado e não pode ser alterada.

### RecurringPlan
`id, code (REC-AAAA-NNN), chefId, clientName, modalityId, menuTitle, frequency, time, guests, estimatedPerOccurrence, status, occurrences[] {date,time,status,conflictReason?}, createdAt`.

### LiveTrackingSession
`id, bookingId, bookingCode, chefId, clientName, modality, mode (demo|real_gps), status, connectionState, accessToken, publisherToken?, participantIds[], origin, destination, destinationLabel, currentPosition, routeWaypoints[], demoProgress, distanceRemainingKm, etaMinutes, etaApproximate, estimatedArrivalClock, lastUpdatedAt, staleThresholdMs, delayMinutes?, delayReason?, retentionExpiresAt, mapIllustrative?, gpsAwaitingFirstFix?, retentionScrubbed?, endedAt?, endReason?`.

### CartOrder / CartItem (demo local)
Item: `dishId, chefId, name, image, unitPriceCents, quantity, notes?`.
Pedido: `code (PED-AAAA-NNNNNN), createdAt, items[], subtotalCents, deliveryFeeCents, serviceFeeCents, discountCents, totalCents, fulfillmentMode, paymentMethod, notes`.

## Dados sintéticos

- Cidades: São Paulo, Rio de Janeiro, Porto Alegre, Curitiba, Florianópolis, Goiânia, Brasília, Belo Horizonte, Caxias do Sul, Nova Petrópolis, Gramado, Canela.
- Endereços: “Rua Sintética, N · bairro, cidade”.
- Geração determinística em `src/data/generated.ts` (seed fixa), sem mistura com dados reais.
- Datas relativas ao dia atual; nenhuma data fixa no passado para disponibilidade.

## Fotografias e licenças

- Origem: Unsplash (`images.unsplash.com`) — licença Unsplash permite uso gratuito, inclusive comercial, sem exigir atribuição; a DuChef registra a fonte por transparência e não sugere endosso dos fotógrafos.
- O mesmo catálogo de retratos é reutilizado na base sintética (120 chefs adicionais). Isso é uma limitação demonstrativa; em produção cada profissional deve enviar sua própria foto com consentimento e moderação.
- Imagens são carregadas por URL com cache do navegador e fallback elegante (`CleanImage`) quando indisponíveis.
- Não há imagens de pessoas reais associadas a identidades reais; nomes e perfis são fictícios.

## Limitações

- Campos de documento são mascarados e fictícios.
- Não há sincronização entre dispositivos; tudo vive no AsyncStorage local.
- Não há dados reais de pessoas, empresas ou endereços.
