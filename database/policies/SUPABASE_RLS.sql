-- DuChef V4 — Supabase RLS (generated; do not edit)
-- DuChef V4 — Supabase Row Level Security
-- Uses auth.uid() and profiles.auth_user_id. Run AFTER FULL_SCHEMA.sql.
-- Helper functions are SECURITY DEFINER so policy evaluation does not recurse.
-- Never use service_role keys in the mobile/web client.

CREATE SCHEMA IF NOT EXISTS app_private;

-- Enable and force RLS on every application table before policies.
DO $$
DECLARE
  target record;
BEGIN
  FOR target IN SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target.tablename);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', target.tablename);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION app_private.current_profile_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT id FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1
$$;

CREATE OR REPLACE FUNCTION app_private.current_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE((SELECT role::text FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1), 'anon')
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users au JOIN public.profiles p ON p.id = au.profile_id WHERE p.auth_user_id = auth.uid() AND au.active)
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin_any(roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users au JOIN public.profiles p ON p.id = au.profile_id
    WHERE p.auth_user_id = auth.uid() AND au.active AND au.admin_role::text = ANY (roles)
  )
$$;

CREATE OR REPLACE FUNCTION app_private.current_chef_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT c.id FROM public.chefs c JOIN public.profiles p ON p.id = c.profile_id
  WHERE p.auth_user_id = auth.uid() LIMIT 1
$$;

CREATE OR REPLACE FUNCTION app_private.can_access_conversation(p_conversation uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = p_conversation
      AND (c.client_profile_id = app_private.current_profile_id() OR c.chef_id = app_private.current_chef_id() OR app_private.is_admin())
  )
$$;

CREATE OR REPLACE FUNCTION app_private.can_access_booking(p_booking uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = p_booking
      AND (
        b.client_profile_id = app_private.current_profile_id()
        OR b.chef_id = app_private.current_chef_id()
        OR EXISTS (SELECT 1 FROM public.delivery_assignments da JOIN public.couriers co ON co.id = da.courier_id
                   WHERE da.booking_id = b.id AND co.profile_id = app_private.current_profile_id())
        OR app_private.is_admin()
      )
  )
$$;

-- BEGIN SHARED POLICIES
-- Public catalog: active records readable by everyone.
DROP POLICY IF EXISTS categories_public_read ON public.categories;
CREATE POLICY categories_public_read ON public.categories FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS categories_admin_write ON public.categories;
CREATE POLICY categories_admin_write ON public.categories FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes','marketing']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes','marketing']));

DROP POLICY IF EXISTS chefs_public_read ON public.chefs;
CREATE POLICY chefs_public_read ON public.chefs FOR SELECT
  USING (approval_status = 'approved' OR profile_id = app_private.current_profile_id() OR app_private.is_admin());
DROP POLICY IF EXISTS chefs_self_update ON public.chefs;
CREATE POLICY chefs_self_update ON public.chefs FOR UPDATE
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']));

DROP POLICY IF EXISTS menus_public_read ON public.menus;
CREATE POLICY menus_public_read ON public.menus FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS dishes_public_read ON public.dishes;
CREATE POLICY dishes_public_read ON public.dishes FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS experiences_public_read ON public.experiences;
CREATE POLICY experiences_public_read ON public.experiences FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS modalities_public_read ON public.service_modalities;
CREATE POLICY modalities_public_read ON public.service_modalities FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS availability_chef_read ON public.availability_slots;
CREATE POLICY availability_chef_read ON public.availability_slots FOR SELECT
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin());

-- Profiles.
DROP POLICY IF EXISTS profiles_self_read ON public.profiles;
CREATE POLICY profiles_self_read ON public.profiles FOR SELECT
  USING (id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento','financeiro']));
DROP POLICY IF EXISTS profiles_self_update ON public.profiles;
CREATE POLICY profiles_self_update ON public.profiles FOR UPDATE
  USING (id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));

DROP POLICY IF EXISTS admin_users_admin_read ON public.admin_users;
CREATE POLICY admin_users_admin_read ON public.admin_users FOR SELECT USING (app_private.is_admin());
DROP POLICY IF EXISTS admin_users_super_write ON public.admin_users;
CREATE POLICY admin_users_super_write ON public.admin_users FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin'])) WITH CHECK (app_private.is_admin_any(ARRAY['super_admin']));

DROP POLICY IF EXISTS admin_permissions_read ON public.admin_permissions;
CREATE POLICY admin_permissions_read ON public.admin_permissions FOR SELECT USING (app_private.is_admin());
DROP POLICY IF EXISTS admin_permissions_super_write ON public.admin_permissions;
CREATE POLICY admin_permissions_super_write ON public.admin_permissions FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin'])) WITH CHECK (app_private.is_admin_any(ARRAY['super_admin']));

-- Families and addresses.
DROP POLICY IF EXISTS families_owner ON public.families;
CREATE POLICY families_owner ON public.families FOR ALL
  USING (owner_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (owner_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS family_members_owner ON public.family_members;
CREATE POLICY family_members_owner ON public.family_members FOR ALL
  USING (EXISTS (SELECT 1 FROM public.families f WHERE f.id = family_id AND (f.owner_profile = app_private.current_profile_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.families f WHERE f.id = family_id AND (f.owner_profile = app_private.current_profile_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS addresses_owner ON public.addresses;
CREATE POLICY addresses_owner ON public.addresses FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));

-- Corporate accounts.
DROP POLICY IF EXISTS companies_member_read ON public.companies;
CREATE POLICY companies_member_read ON public.companies FOR SELECT
  USING (
    app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento'])
    OR EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.company_id = companies.id AND cu.profile_id = app_private.current_profile_id() AND cu.active)
  );
DROP POLICY IF EXISTS companies_admin_write ON public.companies;
CREATE POLICY companies_admin_write ON public.companies FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes']));
DROP POLICY IF EXISTS company_users_member_read ON public.company_users;
CREATE POLICY company_users_member_read ON public.company_users FOR SELECT
  USING (
    profile_id = app_private.current_profile_id()
    OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento'])
    OR EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.company_id = company_users.company_id AND cu.profile_id = app_private.current_profile_id() AND cu.active)
  );
DROP POLICY IF EXISTS cost_centers_member_read ON public.cost_centers;
CREATE POLICY cost_centers_member_read ON public.cost_centers FOR SELECT
  USING (
    app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro'])
    OR EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.company_id = cost_centers.company_id AND cu.profile_id = app_private.current_profile_id() AND cu.active)
  );

-- Proposals.
DROP POLICY IF EXISTS proposals_participant ON public.proposals;
CREATE POLICY proposals_participant ON public.proposals FOR SELECT
  USING (
    client_profile_id = app_private.current_profile_id()
    OR chef_id = app_private.current_chef_id()
    OR app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento'])
  );
DROP POLICY IF EXISTS proposals_client_insert ON public.proposals;
CREATE POLICY proposals_client_insert ON public.proposals FOR INSERT
  WITH CHECK (client_profile_id = app_private.current_profile_id());
DROP POLICY IF EXISTS proposals_participant_update ON public.proposals;
CREATE POLICY proposals_participant_update ON public.proposals FOR UPDATE
  USING (client_profile_id = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (client_profile_id = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin());

-- Bookings.
DROP POLICY IF EXISTS bookings_participant_read ON public.bookings;
CREATE POLICY bookings_participant_read ON public.bookings FOR SELECT USING (app_private.can_access_booking(id));
DROP POLICY IF EXISTS bookings_client_insert ON public.bookings;
CREATE POLICY bookings_client_insert ON public.bookings FOR INSERT
  WITH CHECK (client_profile_id = app_private.current_profile_id());
DROP POLICY IF EXISTS bookings_participant_update ON public.bookings;
CREATE POLICY bookings_participant_update ON public.bookings FOR UPDATE
  USING (app_private.can_access_booking(id))
  WITH CHECK (app_private.can_access_booking(id));

-- Cart orders.
DROP POLICY IF EXISTS cart_orders_owner ON public.cart_orders;
CREATE POLICY cart_orders_owner ON public.cart_orders FOR ALL
  USING (client_profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento']))
  WITH CHECK (client_profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento']));
DROP POLICY IF EXISTS cart_items_owner ON public.cart_order_items;
CREATE POLICY cart_items_owner ON public.cart_order_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.cart_orders o WHERE o.id = order_id AND (o.client_profile_id = app_private.current_profile_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cart_orders o WHERE o.id = order_id AND (o.client_profile_id = app_private.current_profile_id() OR app_private.is_admin())));

-- Events/teams.
DROP POLICY IF EXISTS events_participant ON public.events;
CREATE POLICY events_participant ON public.events FOR SELECT
  USING (client_profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS events_client_insert ON public.events;
CREATE POLICY events_client_insert ON public.events FOR INSERT WITH CHECK (client_profile_id = app_private.current_profile_id());
DROP POLICY IF EXISTS event_teams_read ON public.event_teams;
CREATE POLICY event_teams_read ON public.event_teams FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND (e.client_profile_id = app_private.current_profile_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS team_roles_read ON public.event_team_roles;
CREATE POLICY team_roles_read ON public.event_team_roles FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.event_teams t JOIN public.events e ON e.id = t.event_id WHERE t.id = team_id AND (e.client_profile_id = app_private.current_profile_id() OR app_private.is_admin())));

-- Conversations and messages.
DROP POLICY IF EXISTS conversations_participant ON public.conversations;
CREATE POLICY conversations_participant ON public.conversations FOR ALL
  USING (client_profile_id = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (client_profile_id = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin());
DROP POLICY IF EXISTS messages_participant ON public.messages;
CREATE POLICY messages_participant ON public.messages FOR ALL
  USING (app_private.can_access_conversation(conversation_id))
  WITH CHECK (app_private.can_access_conversation(conversation_id));

-- Support.
DROP POLICY IF EXISTS tickets_requester_admin ON public.support_tickets;
CREATE POLICY tickets_requester_admin ON public.support_tickets FOR ALL
  USING (requester_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento','suporte_seguranca']))
  WITH CHECK (requester_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento','suporte_seguranca']));
DROP POLICY IF EXISTS ticket_messages_access ON public.ticket_messages;
CREATE POLICY ticket_messages_access ON public.ticket_messages FOR ALL
  USING (EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND (t.requester_profile = app_private.current_profile_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND (t.requester_profile = app_private.current_profile_id() OR app_private.is_admin())));

-- Reviews.
DROP POLICY IF EXISTS reviews_public_read ON public.reviews;
CREATE POLICY reviews_public_read ON public.reviews FOR SELECT
  USING (status = 'visivel' OR client_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS reviews_client_insert ON public.reviews;
CREATE POLICY reviews_client_insert ON public.reviews FOR INSERT
  WITH CHECK (client_profile = app_private.current_profile_id());
DROP POLICY IF EXISTS reviews_admin_update ON public.reviews;
CREATE POLICY reviews_admin_update ON public.reviews FOR UPDATE
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));

-- Finance.
DROP POLICY IF EXISTS payments_participant ON public.payments;
CREATE POLICY payments_participant ON public.payments FOR SELECT
  USING (
    app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','auditoria'])
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (b.client_profile_id = app_private.current_profile_id() OR b.chef_id = app_private.current_chef_id()))
  );
DROP POLICY IF EXISTS ledger_finance_read ON public.ledger_entries;
CREATE POLICY ledger_finance_read ON public.ledger_entries FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','auditoria']) OR account_id = app_private.current_chef_id()::text);
DROP POLICY IF EXISTS payouts_chef_admin ON public.payouts;
CREATE POLICY payouts_chef_admin ON public.payouts FOR SELECT
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','financeiro','operacoes']));
DROP POLICY IF EXISTS wallets_owner_admin ON public.wallets;
CREATE POLICY wallets_owner_admin ON public.wallets FOR SELECT
  USING (owner_id = app_private.current_chef_id()::text OR app_private.is_admin_any(ARRAY['super_admin','financeiro','operacoes']));

-- Loyalty, gift cards, coupons.
DROP POLICY IF EXISTS loyalty_self_admin ON public.loyalty_accounts;
CREATE POLICY loyalty_self_admin ON public.loyalty_accounts FOR SELECT
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','financeiro','atendimento']));
DROP POLICY IF EXISTS loyalty_entries_self_admin ON public.loyalty_entries;
CREATE POLICY loyalty_entries_self_admin ON public.loyalty_entries FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.loyalty_accounts la WHERE la.id = account_id AND (la.profile_id = app_private.current_profile_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS gift_cards_recipient_admin ON public.gift_cards;
CREATE POLICY gift_cards_recipient_admin ON public.gift_cards FOR SELECT
  USING (created_by = app_private.current_profile_id() OR recipient_email = (SELECT email FROM public.profiles WHERE id = app_private.current_profile_id()) OR app_private.is_admin_any(ARRAY['super_admin','financeiro']));
DROP POLICY IF EXISTS coupons_public_read ON public.coupons;
CREATE POLICY coupons_public_read ON public.coupons FOR SELECT USING (active OR app_private.is_admin());

-- Chef operations.
DROP POLICY IF EXISTS inventory_chef_admin ON public.inventory_items;
CREATE POLICY inventory_chef_admin ON public.inventory_items FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']));
DROP POLICY IF EXISTS recipes_chef_admin ON public.recipes;
CREATE POLICY recipes_chef_admin ON public.recipes FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']));

-- Live.
DROP POLICY IF EXISTS live_participant ON public.live_sessions;
CREATE POLICY live_participant ON public.live_sessions FOR SELECT
  USING (app_private.can_access_booking(booking_id) OR app_private.is_admin_any(ARRAY['super_admin','operacoes','seguranca']));
DROP POLICY IF EXISTS live_positions_participant ON public.live_positions;
CREATE POLICY live_positions_participant ON public.live_positions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.live_sessions s WHERE s.id = session_id AND (app_private.can_access_booking(s.booking_id) OR app_private.is_admin())));

-- Marketing and settings.
DROP POLICY IF EXISTS campaigns_public_read ON public.campaigns;
CREATE POLICY campaigns_public_read ON public.campaigns FOR SELECT USING (status = 'ativa' OR app_private.is_admin());
DROP POLICY IF EXISTS campaigns_marketing_write ON public.campaigns;
CREATE POLICY campaigns_marketing_write ON public.campaigns FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','marketing','operacoes']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','marketing','operacoes']));
DROP POLICY IF EXISTS platform_settings_read ON public.platform_settings;
CREATE POLICY platform_settings_read ON public.platform_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS platform_settings_super_write ON public.platform_settings;
CREATE POLICY platform_settings_super_write ON public.platform_settings FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin'])) WITH CHECK (app_private.is_admin_any(ARRAY['super_admin']));

-- Verification, consents and privacy.
DROP POLICY IF EXISTS verification_chef_admin ON public.verification_profiles;
CREATE POLICY verification_chef_admin ON public.verification_profiles FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao','seguranca']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']));
DROP POLICY IF EXISTS consents_self_admin ON public.consents;
CREATE POLICY consents_self_admin ON public.consents FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca']));
DROP POLICY IF EXISTS data_exports_self_admin ON public.data_export_requests;
CREATE POLICY data_exports_self_admin ON public.data_export_requests FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca']));

-- Audit.
DROP POLICY IF EXISTS audit_admin_read ON public.audit_logs;
CREATE POLICY audit_admin_read ON public.audit_logs FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria','financeiro','operacoes']));
DROP POLICY IF EXISTS admin_audit_read ON public.admin_audit_logs;
CREATE POLICY admin_audit_read ON public.admin_audit_logs FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']));
DROP POLICY IF EXISTS audit_append ON public.audit_logs;
CREATE POLICY audit_append ON public.audit_logs FOR INSERT WITH CHECK (true);

-- Notifications.
DROP POLICY IF EXISTS notifications_owner ON public.notifications;
CREATE POLICY notifications_owner ON public.notifications FOR SELECT
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','atendimento']));
DROP POLICY IF EXISTS notification_prefs_owner ON public.notification_preferences;
CREATE POLICY notification_prefs_owner ON public.notification_preferences FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin())
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin());
-- Remaining private child tables (default deny becomes explicit least privilege).
DROP POLICY IF EXISTS booking_items_access ON public.booking_items;
CREATE POLICY booking_items_access ON public.booking_items FOR ALL
  USING (app_private.can_access_booking(booking_id)) WITH CHECK (app_private.can_access_booking(booking_id));
DROP POLICY IF EXISTS proposal_items_access ON public.proposal_items;
CREATE POLICY proposal_items_access ON public.proposal_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.proposals p WHERE p.id = proposal_id AND (p.client_profile_id = app_private.current_profile_id() OR p.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS recurring_occurrences_access ON public.recurring_occurrences;
CREATE POLICY recurring_occurrences_access ON public.recurring_occurrences FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.recurring_plans rp WHERE rp.id = plan_id AND (rp.client_profile_id = app_private.current_profile_id() OR rp.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS conversation_participants_access ON public.conversation_participants;
CREATE POLICY conversation_participants_access ON public.conversation_participants FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin())
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin());
DROP POLICY IF EXISTS couriers_self_admin ON public.couriers;
CREATE POLICY couriers_self_admin ON public.couriers FOR SELECT
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS delivery_assignments_courier ON public.delivery_assignments;
CREATE POLICY delivery_assignments_courier ON public.delivery_assignments FOR SELECT
  USING (
    courier_id IN (SELECT id FROM public.couriers WHERE profile_id = app_private.current_profile_id())
    OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento'])
    OR (booking_id IS NOT NULL AND app_private.can_access_booking(booking_id))
  );
DROP POLICY IF EXISTS delivery_attempts_access ON public.delivery_attempts;
CREATE POLICY delivery_attempts_access ON public.delivery_attempts FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.delivery_assignments da WHERE da.id = assignment_id AND (
    da.courier_id IN (SELECT id FROM public.couriers WHERE profile_id = app_private.current_profile_id())
    OR app_private.is_admin()
    OR (da.booking_id IS NOT NULL AND app_private.can_access_booking(da.booking_id))
  )));
DROP POLICY IF EXISTS inventory_lots_chef ON public.inventory_lots;
CREATE POLICY inventory_lots_chef ON public.inventory_lots FOR ALL
  USING (EXISTS (SELECT 1 FROM public.inventory_items i WHERE i.id = item_id AND (i.chef_id = app_private.current_chef_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.inventory_items i WHERE i.id = item_id AND (i.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS stock_movements_chef ON public.stock_movements;
CREATE POLICY stock_movements_chef ON public.stock_movements FOR ALL
  USING (EXISTS (SELECT 1 FROM public.inventory_items i WHERE i.id = item_id AND (i.chef_id = app_private.current_chef_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.inventory_items i WHERE i.id = item_id AND (i.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS waste_chef_admin ON public.waste_logs;
CREATE POLICY waste_chef_admin ON public.waste_logs FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin());
DROP POLICY IF EXISTS recipe_ingredients_access ON public.recipe_ingredients;
CREATE POLICY recipe_ingredients_access ON public.recipe_ingredients FOR ALL
  USING (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (r.chef_id = app_private.current_chef_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (r.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS equipment_chef_admin ON public.equipment;
CREATE POLICY equipment_chef_admin ON public.equipment FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin());
DROP POLICY IF EXISTS shopping_lists_chef ON public.shopping_lists;
CREATE POLICY shopping_lists_chef ON public.shopping_lists FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin());
DROP POLICY IF EXISTS shopping_items_access ON public.shopping_items;
CREATE POLICY shopping_items_access ON public.shopping_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.shopping_lists sl WHERE sl.id = list_id AND (sl.chef_id = app_private.current_chef_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.shopping_lists sl WHERE sl.id = list_id AND (sl.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS gift_card_transactions_access ON public.gift_card_transactions;
CREATE POLICY gift_card_transactions_access ON public.gift_card_transactions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.gift_cards gc WHERE gc.id = gift_card_id AND (gc.created_by = app_private.current_profile_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS review_reports_moderation ON public.review_reports;
CREATE POLICY review_reports_moderation ON public.review_reports FOR ALL
  USING (reporter_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (reporter_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS verification_docs_access ON public.verification_documents;
CREATE POLICY verification_docs_access ON public.verification_documents FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao','seguranca']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']));
DROP POLICY IF EXISTS deletion_requests_self_admin ON public.account_deletion_requests;
CREATE POLICY deletion_requests_self_admin ON public.account_deletion_requests FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca']));
DROP POLICY IF EXISTS settings_versions_admin ON public.platform_settings_versions;
CREATE POLICY settings_versions_admin ON public.platform_settings_versions FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','auditoria','operacoes']));
DROP POLICY IF EXISTS admin_actions_read ON public.admin_actions;
CREATE POLICY admin_actions_read ON public.admin_actions FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']));
DROP POLICY IF EXISTS admin_actions_append ON public.admin_actions;
CREATE POLICY admin_actions_append ON public.admin_actions FOR INSERT WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS contracts_participant ON public.contracts;
CREATE POLICY contracts_participant ON public.contracts FOR SELECT
  USING (
    app_private.is_admin()
    OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.client_profile_id = app_private.current_profile_id())
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND app_private.can_access_booking(b.id))
    OR EXISTS (SELECT 1 FROM public.companies co JOIN public.company_users cu ON cu.company_id = co.id WHERE co.id = company_id AND cu.profile_id = app_private.current_profile_id())
  );
DROP POLICY IF EXISTS refunds_participant ON public.refunds;
CREATE POLICY refunds_participant ON public.refunds FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','auditoria']) OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND app_private.can_access_booking(b.id)));
DROP POLICY IF EXISTS disputes_participant ON public.disputes;
CREATE POLICY disputes_participant ON public.disputes FOR SELECT
  USING (client_profile = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento','seguranca']));
DROP POLICY IF EXISTS withdrawals_admin ON public.withdrawals;
CREATE POLICY withdrawals_admin ON public.withdrawals FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','auditoria']) OR EXISTS (SELECT 1 FROM public.wallets w WHERE w.id = wallet_id AND w.owner_id = app_private.current_chef_id()::text));
DROP POLICY IF EXISTS commission_rules_read ON public.commission_rules;
CREATE POLICY commission_rules_read ON public.commission_rules FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','operacoes','auditoria']));
DROP POLICY IF EXISTS plans_public_read ON public.plans;
CREATE POLICY plans_public_read ON public.plans FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS subscriptions_owner_admin ON public.subscriptions;
CREATE POLICY subscriptions_owner_admin ON public.subscriptions FOR SELECT
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','financeiro','operacoes']));
DROP POLICY IF EXISTS featured_content_public ON public.featured_content;
CREATE POLICY featured_content_public ON public.featured_content FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS featured_content_admin_write ON public.featured_content;
CREATE POLICY featured_content_admin_write ON public.featured_content FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','marketing','operacoes']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','marketing','operacoes']));
-- END SHARED POLICIES

INSERT INTO public.schema_migrations (version, description)
VALUES ('0014', 'PostgreSQL generic RLS: helpers, default deny and resource policies')
ON CONFLICT (version) DO NOTHING;
