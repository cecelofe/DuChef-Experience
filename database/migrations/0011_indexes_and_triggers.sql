-- DuChef V4 — 0011 secondary indexes, constraints and updated_at triggers

CREATE INDEX IF NOT EXISTS bookings_date_status_idx ON public.bookings (service_date, status);
CREATE INDEX IF NOT EXISTS bookings_payment_idx ON public.bookings (payment_status) WHERE status <> 'cancelado';
CREATE INDEX IF NOT EXISTS cart_orders_status_idx ON public.cart_orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS events_date_status_idx ON public.events (event_date, status);
CREATE INDEX IF NOT EXISTS proposals_date_status_idx ON public.proposals (service_date, status);
CREATE INDEX IF NOT EXISTS reviews_rating_idx ON public.reviews (chef_id, rating) WHERE status = 'visivel';
CREATE INDEX IF NOT EXISTS messages_unread_idx ON public.messages (conversation_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS support_tickets_assignee_idx ON public.support_tickets (assigned_admin, status);
CREATE INDEX IF NOT EXISTS payments_created_idx ON public.payments (created_at DESC);
CREATE INDEX IF NOT EXISTS ledger_created_idx ON public.ledger_entries (created_at DESC);
CREATE INDEX IF NOT EXISTS payouts_status_idx ON public.payouts (status, created_at DESC);
CREATE INDEX IF NOT EXISTS inventory_expiry_idx ON public.inventory_lots (expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS notifications_unread_idx ON public.notifications (profile_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS audit_actor_idx ON public.audit_logs (actor_profile, created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_role_idx ON public.admin_audit_logs (actor_role, created_at DESC);

-- Attach updated_at maintenance to every table that exposes updated_at.
DO $$
DECLARE
  target record;
BEGIN
  FOR target IN
    SELECT table_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND column_name = 'updated_at'
      AND table_name NOT LIKE 'pg_%'
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON public.%1$I', target.table_name);
    EXECUTE format(
      'CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      target.table_name
    );
  END LOOP;
END $$;

INSERT INTO public.schema_migrations (version, description)
VALUES ('0011', 'secondary indexes and updated_at triggers')
ON CONFLICT (version) DO NOTHING;
