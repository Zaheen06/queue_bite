const { Client } = require('pg');

// Fix SSL 
// postgres.xlxpuxwoagbgrncpurus:Johnsnow%40786@aws-0-ap-south-1.pooler.supabase.com:6543/postgres

const config = {
    connectionString: 'postgresql://postgres.xlxpuxwoagbgrncpurus:Johnsnow%40786@aws-0-ap-south-1.pooler.supabase.com:6543/postgres',
    ssl: { rejectUnauthorized: false }
};

const sqlFix = `
-- Drop public.users if it exists (the source of conflict)
DROP TABLE IF EXISTS public.users CASCADE;

-- Ensure profiles is referencing auth.users correctly
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_id_fkey,
  DROP CONSTRAINT IF EXISTS profiles_user_id_fkey; 

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_id_fkey 
  FOREIGN KEY (id) 
  REFERENCES auth.users(id) 
  ON DELETE CASCADE;

-- Ensure wallets references profiles
ALTER TABLE public.wallets
  DROP CONSTRAINT IF EXISTS wallets_user_id_fkey;

ALTER TABLE public.wallets
  ADD CONSTRAINT wallets_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES public.profiles(id)
  ON DELETE CASCADE;

-- Create robust trigger function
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

-- Reset Trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Reset RLS Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enable read access for all users" ON public.profiles;
CREATE POLICY "Enable read access for all users" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.profiles;
CREATE POLICY "Enable insert for authenticated users only" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Enable update for users based on email" ON public.profiles;
CREATE POLICY "Enable update for users based on email" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Enable read access for all users" ON public.wallets;
CREATE POLICY "Enable read access for all users" ON public.wallets FOR SELECT USING (true);
`;

async function applyFinalFix() {
    const client = new Client(config);
    try {
        console.log('Connecting via Pooler (SSL permissive)...');
        await client.connect();
        console.log('✅ Connected successfully!');

        console.log('Running SQL Fix...');
        await client.query(sqlFix);
        console.log('✅ Fix applied successfully!');

        await client.end();
    } catch (err) {
        console.error('❌ Connection failed:', err.message);
    }
}

applyFinalFix();
