-- Create Coupons Table
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  value NUMERIC NOT NULL,
  min_order_amount NUMERIC DEFAULT 0,
  expiry_date TIMESTAMPTZ,
  usage_limit INTEGER,
  used_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  kitchen_id UUID REFERENCES public.kitchens(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- Policies
-- Everyone can read coupons (to validate them)
DROP POLICY IF EXISTS "Enable read access for all users" ON public.coupons;
CREATE POLICY "Enable read access for all users" ON public.coupons FOR SELECT USING (true);

-- Only admins/authenticated users can create/update (simplifying to authenticated for now as we don't have strict admin roles yet)
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.coupons;
CREATE POLICY "Enable insert for authenticated users" ON public.coupons FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.coupons;
CREATE POLICY "Enable update for authenticated users" ON public.coupons FOR UPDATE USING (auth.role() = 'authenticated');

-- Indexes
CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons(code);
