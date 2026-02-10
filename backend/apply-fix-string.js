const { Client } = require('pg');

// Construct ID: postgres.xlxpuxwoagbgrncpurus
// Host: aws-0-ap-south-1.pooler.supabase.com
// Password with escaped special char: Johnsnow%40786
// Port: 6543

const connectionString = 'postgresql://postgres.xlxpuxwoagbgrncpurus:Johnsnow%40786@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require';

const sqlFix = `
DROP TABLE IF EXISTS public.users CASCADE;

ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_id_fkey;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_id_fkey 
  FOREIGN KEY (id) 
  REFERENCES auth.users(id) 
  ON DELETE CASCADE;

ALTER TABLE public.wallets
  DROP CONSTRAINT IF EXISTS wallets_user_id_fkey;

ALTER TABLE public.wallets
  ADD CONSTRAINT wallets_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES public.profiles(id)
  ON DELETE CASCADE;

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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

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

DROP POLICY IF EXISTS "Enable update for users based on user_id" ON public.wallets;
CREATE POLICY "Enable update for users based on user_id" ON public.wallets FOR UPDATE USING (auth.uid() = user_id);
`;

async function applyFix() {
    console.log('Connecting with connection string...');
    const client = new Client({ connectionString });

    try {
        await client.connect();
        console.log('✅ Connected successfully to aws-0!');

        console.log('Running SQL Fix...');
        await client.query(sqlFix);
        console.log('✅ Fix applied successfully!');

        await client.end();
    } catch (err) {
        console.error('❌ Failed on aws-0 port 6543:', err.message);

        // Fallback: Try aws-1 with port 5432 (User's specific string)
        console.log('Retrying with aws-1 and port 5432...');
        const conn2 = 'postgresql://postgres.xlxpuxwoagbgrncpurus:Johnsnow%40786@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require';
        const client2 = new Client({ connectionString: conn2 });

        try {
            await client2.connect();
            console.log('✅ Connected successfully to aws-0 port 5432!');
            await client2.query(sqlFix);
            console.log('✅ Fix applied successfully!');
            await client2.end();
        } catch (err2) {
            console.error('❌ Failed on aws-1 port 5432:', err2.message);
        }
    }
}

applyFix();
