# Diagrama ER — DuChef V4

Diagrama lógico resumido. O schema completo tem ~92 comandos `CREATE TABLE` e cobre todos os domínios listados em `SQL_MIGRACAO.md`.

```mermaid
erDiagram
  PROFILES ||--o| CHEFS : "perfil profissional"
  PROFILES ||--o{ ADMIN_USERS : "papéis"
  PROFILES ||--o{ FAMILIES : "titular"
  FAMILIES ||--o{ FAMILY_MEMBERS : "membros"
  PROFILES ||--o{ ADDRESSES : "endereços"
  COMPANIES ||--o{ COMPANY_USERS : "usuários"
  COMPANIES ||--o{ COST_CENTERS : "centros"
  COMPANIES ||--o{ COMPANY_BRANCHES : "filiais"
  ADDRESSES }o--o| COMPANIES : "empresa"

  CATEGORIES ||--o{ CHEF_CATEGORIES : "categorias"
  CHEFS ||--o{ CHEF_CATEGORIES : "chef"
  CHEFS ||--o{ MENUS : "cardápios"
  CHEFS ||--o{ DISHES : "pratos"
  MENUS ||--o{ DISHES : "pratos"
  DISHES ||--o{ DISH_INGREDIENTS : "ingredientes"
  INGREDIENTS ||--o{ DISH_INGREDIENTS : "ingrediente"
  DISHES ||--o{ DISH_ALLERGENS : "alergênicos"
  ALLERGENS ||--o{ DISH_ALLERGENS : "alergênico"
  CHEFS ||--o{ AVAILABILITY_SLOTS : "agenda"
  CHEFS ||--o{ SERVICES : "serviços"
  SERVICE_MODALITIES ||--o{ SERVICES : "modalidade"

  CHEFS ||--o{ PROPOSALS : "propostas"
  PROFILES ||--o{ PROPOSALS : "cliente"
  PROPOSALS ||--o{ PROPOSAL_ITEMS : "itens"
  PROPOSALS ||--o| BOOKINGS : "aceite"
  CHEFS ||--o{ BOOKINGS : "reservas"
  PROFILES ||--o{ BOOKINGS : "cliente"
  MENUS ||--o| BOOKINGS : "menu"
  ADDRESSES ||--o| BOOKINGS : "endereço"
  BOOKINGS ||--o{ BOOKING_ITEMS : "itens"
  BOOKINGS ||--o{ REVIEWS : "avaliação"
  BOOKINGS ||--o{ PAYMENTS : "pagamentos"
  BOOKINGS ||--o{ PAYOUTS : "repasses"
  BOOKINGS ||--o{ DELIVERY_ASSIGNMENTS : "entrega"
  BOOKINGS ||--o{ LIVE_SESSIONS : "Live"
  LIVE_SESSIONS ||--o{ LIVE_POSITIONS : "posições"

  PROFILES ||--o{ CART_ORDERS : "sacola"
  CART_ORDERS ||--o{ CART_ORDER_ITEMS : "itens"
  CART_ORDERS ||--o{ DELIVERY_ASSIGNMENTS : "entrega"
  COURIERS ||--o{ DELIVERY_ASSIGNMENTS : "entregador"
  DELIVERY_ASSIGNMENTS ||--o{ DELIVERY_ATTEMPTS : "tentativas"

  COMPANIES ||--o{ EVENTS : "eventos"
  PROFILES ||--o{ EVENTS : "cliente"
  EVENTS ||--o{ EVENT_TEAMS : "equipes"
  EVENT_TEAMS ||--o{ EVENT_TEAM_ROLES : "funções"
  CHEFS ||--o{ EVENT_TEAM_ROLES : "profissional"
  EVENTS ||--o{ CONTRACTS : "contrato"
  CHEFS ||--o{ RECURRING_PLANS : "recorrências"
  RECURRING_PLANS ||--o{ RECURRING_OCCURRENCES : "ocorrências"

  CHEFS ||--o{ INVENTORY_ITEMS : "estoque"
  INVENTORY_ITEMS ||--o{ INVENTORY_LOTS : "lotes"
  INVENTORY_ITEMS ||--o{ STOCK_MOVEMENTS : "movimentos"
  CHEFS ||--o{ RECIPES : "fichas técnicas"
  RECIPES ||--o{ RECIPE_INGREDIENTS : "ingredientes"
  CHEFS ||--o{ EQUIPMENT : "equipamentos"
  CHEFS ||--o{ SHOPPING_LISTS : "compras"
  SHOPPING_LISTS ||--o{ SHOPPING_ITEMS : "itens"

  PAYMENTS ||--o{ LEDGER_ENTRIES : "lançamentos"
  PAYMENTS ||--o{ REFUNDS : "estornos"
  PAYMENTS }o--|| BOOKINGS : "origem"
  PAYOUTS }o--|| BOOKINGS : "origem"
  WALLETS ||--o{ WITHDRAWALS : "saques"
  PROFILES ||--o| LOYALTY_ACCOUNTS : "fidelidade"
  LOYALTY_ACCOUNTS ||--o{ LOYALTY_ENTRIES : "extrato"
  COUPONS ||--o{ COUPON_REDEMPTIONS : "resgates"
  BOOKINGS }o--o| COUPONS : "cupom"
  GIFT_CARDS ||--o{ GIFT_CARD_TRANSACTIONS : "histórico"
  PLANS ||--o{ SUBSCRIPTIONS : "assinaturas"

  CHEFS ||--o| VERIFICATION_PROFILES : "verificação"
  VERIFICATION_PROFILES ||--o{ VERIFICATION_DOCUMENTS : "documentos"
  PROFILES ||--o{ CONSENTS : "consentimentos"
  PROFILES ||--o{ DATA_EXPORT_REQUESTS : "exportação LGPD"
  PROFILES ||--o{ ACCOUNT_DELETION_REQUESTS : "exclusão"
  PROFILES ||--o{ NOTIFICATION_PREFERENCES : "preferências"
  PROFILES ||--o{ NOTIFICATIONS : "notificações"

  CHEFS ||--o{ CONVERSATIONS : "conversas"
  PROFILES ||--o{ CONVERSATIONS : "cliente"
  CONVERSATIONS ||--o{ CONVERSATION_PARTICIPANTS : "participantes"
  CONVERSATIONS ||--o{ MESSAGES : "mensagens"
  PROFILES ||--o{ SUPPORT_TICKETS : "solicitante"
  SUPPORT_TICKETS ||--o{ TICKET_MESSAGES : "thread"
  REVIEWS ||--o{ REVIEW_REPORTS : "denúncias"

  ADMIN_USERS }o--|| PROFILES : "admin"
  ADMIN_PERMISSIONS }o--|| ADMIN_USERS : "matriz"
  ADMIN_AUDIT_LOGS }o--|| PROFILES : "ator"
  PLATFORM_SETTINGS ||--o{ PLATFORM_SETTINGS_VERSIONS : "versões"
  PAYMENTS ||--o{ IDEMPOTENCY_KEYS : "idempotência"
  OUTBOX_EVENTS }o--|| BOOKINGS : "evento"
```

## Observações

- Dinheiro em centavos (`BIGINT`).
- `ledger_entries` é append-only.
- Reservas têm exclusão GiST por chef e janela.
- Reviews visíveis exigem booking concluído.
- Tabelas operacionais usam RLS forçada; tabelas sem política negam por padrão.
- O diagrama é lógico; FKs reais e constraints estão nas migrações.
