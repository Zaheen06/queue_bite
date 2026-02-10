-- COMPLETE FIX for Signup/Database Issues
-- Run this in Supabase SQL Editor

-- ==========================================
-- PART 1: AUTH & USER PROFILE FIXES
-- ==========================================

-- 1. Drop conflicting public.users table if it exists (fixes ambiguity)
DROP TABLE IF EXISTS public.users CASCADE;

-- 2. Fix Profiles Foreign Key (point correctly to auth.users)
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_id_fkey,
  DROP CONSTRAINT IF EXISTS profiles_user_id_fkey; 

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_id_fkey 
  FOREIGN KEY (id) 
  REFERENCES auth.users(id) 
  ON DELETE CASCADE;

-- 3. Fix Wallets Foreign Key (point correctly to profiles)
ALTER TABLE public.wallets
  DROP CONSTRAINT IF EXISTS wallets_user_id_fkey;

ALTER TABLE public.wallets
  ADD CONSTRAINT wallets_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES public.profiles(id)
  ON DELETE CASCADE;

-- 4. Recreate Trigger Function (handle metadata correctly)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role, phone)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'name', 'User'),
    COALESCE(new.raw_user_meta_data->>'role', 'user'),
    COALESCE(new.raw_user_meta_data->>'phone', '')
  );

  INSERT INTO public.wallets (user_id, balance)
  VALUES (new.id, 0);

  RETURN new;
END;
$$;

-- 5. Reattach Trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 6. Cleanup old triggers/functions if they exist
DROP TRIGGER IF EXISTS on_profile_created ON profiles;
DROP FUNCTION IF EXISTS create_profile_for_user();
DROP FUNCTION IF EXISTS create_wallet_for_user();

-- 7. Ensure RLS Policies are set (Profiles & Wallets)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

-- Reset Profiles Policies
DROP POLICY IF EXISTS "Enable read access for all users" ON public.profiles;
CREATE POLICY "Enable read access for all users" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.profiles;
CREATE POLICY "Enable insert for authenticated users only" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Enable update for users based on email" ON public.profiles;
CREATE POLICY "Enable update for users based on email" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Reset Wallets Policies
DROP POLICY IF EXISTS "Enable read access for all users" ON public.wallets;
CREATE POLICY "Enable read access for all users" ON public.wallets FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable update for users based on user_id" ON public.wallets;
CREATE POLICY "Enable update for users based on user_id" ON public.wallets FOR UPDATE USING (auth.uid() = user_id);

-- ==========================================
-- PART 2: KITCHENS & MENU FIXES (Fixes Seeding Error)
-- ==========================================

-- 8. Create Kitchens Table (if not exists)
CREATE TABLE IF NOT EXISTS public.kitchens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  cuisine TEXT[] DEFAULT '{}',
  avg_prep_time INTEGER DEFAULT 15,
  is_active BOOLEAN DEFAULT true,
  is_paused BOOLEAN DEFAULT false,
  total_orders INTEGER DEFAULT 0,
  avg_delay INTEGER DEFAULT 0,
  on_time_delivery_rate INTEGER DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Create Menu Items Table (if not exists)
CREATE TABLE IF NOT EXISTS public.menu_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  kitchen_id UUID REFERENCES public.kitchens(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  category TEXT,
  is_available BOOLEAN DEFAULT true,
  image TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Enable RLS for Kitchens & Menu Items
ALTER TABLE public.kitchens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

-- Kitchen Policies
DROP POLICY IF EXISTS "Enable read access for all users" ON public.kitchens;
CREATE POLICY "Enable read access for all users" ON public.kitchens FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.kitchens;
CREATE POLICY "Enable insert for authenticated users" ON public.kitchens FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.kitchens;
CREATE POLICY "Enable update for authenticated users" ON public.kitchens FOR UPDATE USING (auth.role() = 'authenticated');

-- Menu Item Policies
DROP POLICY IF EXISTS "Enable read access for all users" ON public.menu_items;
CREATE POLICY "Enable read access for all users" ON public.menu_items FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.menu_items;
CREATE POLICY "Enable insert for authenticated users" ON public.menu_items FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.menu_items;
CREATE POLICY "Enable update for authenticated users" ON public.menu_items FOR UPDATE USING (auth.role() = 'authenticated');
