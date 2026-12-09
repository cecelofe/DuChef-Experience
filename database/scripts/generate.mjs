#!/usr/bin/env node
/**
 * Reproducible SQL package generator.
 * Run from the repository root: node database/scripts/generate.mjs
 * Sources: migrations, policies and seeds. Outputs are deterministic and
 * contain no credentials, no remote commands and no timestamps.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const write = (relative, content) => fs.writeFileSync(path.join(root, relative), content);

const migrations = fs
  .readdirSync(path.join(root, 'migrations'))
  .filter((file) => /^\d{4}_.*\.sql$/.test(file))
  .sort();

if (migrations.length === 0) throw new Error('Nenhuma migração encontrada');

const fullSchema = [
  '-- DuChef V4 — FULL SCHEMA (generated from migrations; do not edit)',
  '-- Target: PostgreSQL 15+ / Supabase. No demo seed included.',
  '',
  ...migrations.flatMap((file) => [
    `-- ===== migrations/${file} =====`,
    read(`migrations/${file}`).trimEnd(),
    '',
  ]),
].join('\n');

const postgresRls = read('policies/POSTGRESQL_RLS.sql');
const marker = '-- BEGIN SHARED POLICIES';
const sharedIndex = postgresRls.indexOf(marker);
if (sharedIndex < 0) throw new Error('Marcador de políticas compartilhadas ausente');
const sharedPolicies = postgresRls.slice(sharedIndex).trimEnd() + '\n';
const supabaseHelpers = read('policies/SUPABASE_HELPERS.sql').trimEnd();
const hardening = read('policies/SECURITY_HARDENING.sql').trimEnd();
const reference = read('seeds/REFERENCE_DATA.sql').trimEnd();

const supabaseRls = [
  '-- DuChef V4 — Supabase RLS (generated; do not edit)',
  supabaseHelpers,
  '',
  sharedPolicies,
].join('\n');

const postgresInstall = `-- DuChef V4 — INSTALL for generic PostgreSQL via psql (generated)
-- Usage: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/INSTALL_POSTGRESQL.sql
-- Does not load demo data. Demo seed is optional and manual.
\\set ON_ERROR_STOP on
\\echo 'DuChef V4 — installing schema, RLS and hardening'
${migrations.map((file) => `\\ir migrations/${file}`).join('\n')}
\\echo 'Installing generic RLS...'
\\ir policies/POSTGRESQL_RLS.sql
\\echo 'Applying security hardening...'
\\ir policies/SECURITY_HARDENING.sql
\\echo 'Loading reference data...'
\\ir seeds/REFERENCE_DATA.sql
\\echo 'Schema installed. Demo seed is OPTIONAL: database/seeds/DEMO_SEED.sql'
`;

const supabaseInstall = [
  '-- DuChef V4 — INSTALL for Supabase SQL Editor (generated; plain SQL)',
  '-- Includes schema, Supabase RLS, hardening and reference data. Demo seed excluded.',
  '',
  fullSchema,
  '',
  '-- ===== SUPABASE RLS =====',
  supabaseRls,
  '',
  '-- ===== SECURITY HARDENING =====',
  hardening,
  '',
  '-- ===== REFERENCE DATA =====',
  reference,
  '',
].join('\n');

write('schema/FULL_SCHEMA.sql', fullSchema);
write('policies/SUPABASE_RLS.sql', supabaseRls);
write('INSTALL_POSTGRESQL.sql', postgresInstall);
write('INSTALL_SUPABASE.sql', supabaseInstall);
write('functions/DOMAIN_FUNCTIONS.sql', read('migrations/0012_functions_and_triggers.sql'));
write('views/ADMIN_VIEWS.sql', read('migrations/0013_admin_views.sql'));

if (supabaseInstall.includes('\\i')) throw new Error('INSTALL_SUPABASE contém meta-comando psql');
console.log(`Generated: ${migrations.length} migrations, FULL_SCHEMA, INSTALL_POSTGRESQL, INSTALL_SUPABASE, SUPABASE_RLS, functions, views`);
