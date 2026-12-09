-- DuChef V4 — INSTALL for generic PostgreSQL via psql (generated)
-- Usage: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/INSTALL_POSTGRESQL.sql
-- Does not load demo data. Demo seed is optional and manual.
\set ON_ERROR_STOP on
\echo 'DuChef V4 — installing schema, RLS and hardening'
\ir migrations/0001_extensions_and_types.sql
\ir migrations/0002_identity_and_access.sql
\ir migrations/0003_marketplace_catalog.sql
\ir migrations/0004_customers_families_companies.sql
\ir migrations/0005_proposals_and_recurrence.sql
\ir migrations/0006_operations.sql
\ir migrations/0007_finance_promotions.sql
\ir migrations/0008_inventory_reviews.sql
\ir migrations/0009_marketing_settings_privacy.sql
\ir migrations/0010_idempotency_outbox.sql
\ir migrations/0011_indexes_and_triggers.sql
\ir migrations/0012_functions_and_triggers.sql
\ir migrations/0013_admin_views.sql
\echo 'Installing generic RLS...'
\ir policies/POSTGRESQL_RLS.sql
\echo 'Applying security hardening...'
\ir policies/SECURITY_HARDENING.sql
\echo 'Loading reference data...'
\ir seeds/REFERENCE_DATA.sql
\echo 'Schema installed. Demo seed is OPTIONAL: database/seeds/DEMO_SEED.sql'
