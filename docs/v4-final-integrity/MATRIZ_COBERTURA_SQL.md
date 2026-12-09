# Matriz de cobertura SQL — 92 tabelas

Gerada a partir de `database/schema/FULL_SCHEMA.sql`, do manifesto do exportador e do round-trip PostgreSQL 15.

| Tabela | Entidade local | Origem | Exportação | Importação | RLS | Testes | Estado |
|---|---|---|---|---|---|---|---|
| `account_deletion_requests` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `addresses` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `admin_actions` | `admin_actions` | `admin_actions` | JSON+SQL (2) | Round-trip PG15 OK | Sim (2) | Integridade/RLS gerais | Exportado e importado |
| `admin_audit_logs` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `admin_permissions` | — | — | Não exportado | — | Sim (2) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `admin_users` | — | — | Não exportado | — | Sim (2) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `allergens` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `audit_logs` | — | — | Não exportado | — | Sim (2) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `availability_slots` | — | — | Não exportado | — | Sim (2) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `booking_items` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `bookings` | `bookings` | `bookings` | JSON+SQL (303) | Round-trip PG15 OK | Sim (3) | Integridade + financeiro; RLS/SECURITY | Exportado e importado |
| `campaigns` | `campaigns` | `campaigns` | JSON+SQL (5) | Round-trip PG15 OK | Sim (2) | Integridade/RLS gerais | Exportado e importado |
| `cart_order_items` | `cart_order_items` | `cart_order_items` | JSON+SQL (4) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `cart_orders` | `cart_orders` | `cart_orders` | JSON+SQL (3) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `categories` | `categories` | `categories` | JSON+SQL (36) | Round-trip PG15 OK | Sim (2) | Integridade/RLS gerais | Exportado e importado |
| `chef_categories` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `chefs` | `chefs` | `chefs` | JSON+SQL (150) | Round-trip PG15 OK | Sim (2) | Integridade + financeiro; RLS/SECURITY | Exportado e importado |
| `commission_rules` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `companies` | `companies` | `companies` | JSON+SQL (25) | Round-trip PG15 OK | Sim (2) | Integridade/RLS gerais | Exportado e importado |
| `company_branches` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `company_users` | `company_users` | `company_users` | JSON+SQL (50) | Round-trip PG15 OK | Sim (2) | Integridade + financeiro; RLS/SECURITY | Exportado e importado |
| `consents` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `contracts` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `conversation_participants` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `conversations` | `conversations` | `conversations` | JSON+SQL (100) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `cost_centers` | `cost_centers` | `cost_centers` | JSON+SQL (25) | Round-trip PG15 OK | Sim (2) | Integridade/RLS gerais | Exportado e importado |
| `coupon_redemptions` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `coupons` | `coupons` | `coupons` | JSON+SQL (50) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `couriers` | `couriers` | `couriers` | JSON+SQL (6) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `data_export_requests` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `delivery_assignments` | `delivery_assignments` | `delivery_assignments` | JSON+SQL (3) | Round-trip PG15 OK | Sim (1) | Integridade + financeiro; RLS/SECURITY | Exportado e importado |
| `delivery_attempts` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `dish_allergens` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `dish_ingredients` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `dishes` | `dishes` | `dishes` | JSON+SQL (540) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `disputes` | `disputes` | `disputes` | JSON+SQL (25) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `equipment` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `event_team_roles` | `event_team_roles` | `event_team_roles` | JSON+SQL (105) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `event_teams` | `event_teams` | `event_teams` | JSON+SQL (30) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `events` | `events` | `events` | JSON+SQL (40) | Round-trip PG15 OK | Sim (2) | Integridade/RLS gerais | Exportado e importado |
| `experiences` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `families` | `families` | `families` | JSON+SQL (3) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `family_members` | `family_members` | `family_members` | JSON+SQL (5) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `favorite_chefs` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `featured_content` | — | — | Não exportado | — | Sim (2) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `gift_card_transactions` | `gift_card_history` | `gift_card_history` | JSON+SQL (3) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `gift_cards` | `gift_cards` | `gift_cards` | JSON+SQL (2) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `idempotency_keys` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `ingredients` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `integration_jobs` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `inventory_items` | `inventory_items` | `inventory_items` | JSON+SQL (8) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `inventory_lots` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `ledger_entries` | — | — | Não exportado | — | Sim (1) | Integridade + financeiro; RLS/SECURITY | Preparada para uso futuro / derivada |
| `live_positions` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `live_sessions` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `loyalty_accounts` | `loyalty_accounts` | `loyalty_accounts` | JSON+SQL (2) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `loyalty_entries` | `loyalty_entries` | `loyalty_entries` | JSON+SQL (2) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `menus` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `messages` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `notification_preferences` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `notifications` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `outbox_events` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `payments` | — | — | Não exportado | — | Sim (1) | Integridade + financeiro; RLS/SECURITY | Preparada para uso futuro / derivada |
| `payouts` | `payouts` | `payouts` | JSON+SQL (108) | Round-trip PG15 OK | Sim (1) | Integridade + financeiro; RLS/SECURITY | Exportado e importado |
| `plans` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `platform_settings` | `platform_settings` | `platform_settings` | JSON+SQL (1) | Round-trip PG15 OK | Sim (2) | Integridade/RLS gerais | Exportado e importado |
| `platform_settings_versions` | `settings_versions` | `settings_versions` | JSON+SQL (1) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `profiles` | `profiles` | `profiles` | JSON+SQL (1) | Round-trip PG15 OK | Sim (2) | Integridade + financeiro; RLS/SECURITY | Exportado e importado |
| `proposal_items` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `proposals` | `proposals` | `proposals` | JSON+SQL (150) | Round-trip PG15 OK | Sim (3) | Integridade/RLS gerais | Exportado e importado |
| `recipe_ingredients` | `recipe_ingredients` | `recipe_ingredients` | JSON+SQL (8) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `recipes` | `recipes` | `recipes` | JSON+SQL (3) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `recurring_occurrences` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `recurring_plans` | `recurring_plans` | `recurring_plans` | JSON+SQL (40) | Round-trip PG15 OK | Sim (0) | Integridade/RLS gerais | Exportado e importado |
| `refunds` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `review_reports` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `reviews` | `reviews` | `reviews` | JSON+SQL (802) | Round-trip PG15 OK | Sim (3) | Integridade/RLS gerais | Parcial: sem booking_id é rejeitado no SQL |
| `schema_migrations` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `service_modalities` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `services` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `shopping_items` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `shopping_lists` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `stock_movements` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `subscriptions` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `support_tickets` | `support_tickets` | `support_tickets` | JSON+SQL (50) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `ticket_messages` | `ticket_messages` | `ticket_messages` | JSON+SQL (4) | Round-trip PG15 OK | Sim (1) | Integridade/RLS gerais | Exportado e importado |
| `verification_documents` | — | — | Não exportado | — | Sim (2) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `verification_profiles` | — | — | Não exportado | — | Sim (2) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `wallets` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `waste_logs` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `webhook_receipts` | — | — | Não exportado | — | Sim (0) | Integridade/RLS gerais | Preparada para uso futuro / derivada |
| `withdrawals` | — | — | Não exportado | — | Sim (1) | Integridade/RLS gerais | Preparada para uso futuro / derivada |

## Resumo

- Tabelas com entidade local exportada: **36**.
- Tabelas parciais (avaliações sem booking): **1**.
- Tabelas preparadas para uso futuro/derivadas: **55**.
- A lista completa de entidades locais está em `src/services/demoExport.ts` (`SQL_TABLES`).
- Tabelas futuras não recebem dados artificiais; permanecem vazias até a integração real.
