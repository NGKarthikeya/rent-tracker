-- ============================================================
-- RentTracker — Supabase SQL Schema
-- Run this entire script in the Supabase SQL Editor
-- ============================================================

-- 1. Properties
CREATE TABLE IF NOT EXISTS properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  ghmc_property_tax numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- 2. Tenants
CREATE TABLE IF NOT EXISTS tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  lease_start date NOT NULL,
  lease_end date NOT NULL,
  security_deposit numeric DEFAULT 0,
  monthly_rent numeric DEFAULT 0,
  is_active boolean DEFAULT true
);

-- 3. Transactions (rent payments)
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE,
  tenant_id uuid REFERENCES tenants(id) ON DELETE CASCADE,
  month date NOT NULL,
  rent_amount numeric DEFAULT 0,
  electricity numeric DEFAULT 0,
  water numeric DEFAULT 0,
  garbage numeric DEFAULT 0,
  lpg numeric DEFAULT 0,
  parking_fee numeric DEFAULT 0,
  maintenance_fee numeric DEFAULT 0,
  late_fee numeric DEFAULT 0,
  payment_mode text CHECK (payment_mode IN ('cash', 'upi', 'bank_transfer')),
  payment_date date,
  notes text
);

-- 4. Maintenance Logs
CREATE TABLE IF NOT EXISTS maintenance_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE,
  tenant_id uuid REFERENCES tenants(id) ON DELETE SET NULL,
  performed_by text NOT NULL CHECK (performed_by IN ('owner', 'tenant')),
  description text NOT NULL,
  cost numeric DEFAULT 0,
  receipt_url text,
  log_date date NOT NULL DEFAULT CURRENT_DATE
);

-- 5. Inventory Items
CREATE TABLE IF NOT EXISTS inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE,
  item_name text NOT NULL,
  condition text NOT NULL CHECK (condition IN ('good', 'fair', 'damaged', 'missing')) DEFAULT 'good',
  notes text,
  last_checked date
);

-- ============================================================
-- Enable Row Level Security
-- ============================================================
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS Policies — allow all authenticated users full access
-- ============================================================
CREATE POLICY "auth_full_access" ON properties FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_full_access" ON tenants FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_full_access" ON transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_full_access" ON maintenance_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_full_access" ON inventory_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- Enable Realtime for live sync
-- (Also enable in Supabase Dashboard → Database → Replication)
-- ============================================================
-- Run these in Supabase Dashboard → Database → Replication → Enable for:
--   transactions
--   maintenance_logs

-- ============================================================
-- Seed: Add your 3 properties (update names/addresses)
-- ============================================================
INSERT INTO properties (name, address, ghmc_property_tax) VALUES
  ('Property A', 'Flat 101, XYZ Apartments, Hyderabad', 5000),
  ('Property B', 'Flat 202, ABC Complex, Hyderabad', 4500),
  ('Property C', 'Flat 303, DEF Residency, Hyderabad', 6000);
