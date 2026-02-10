require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkUsersTable() {
    console.log('--- Checking for public.users table ---');

    // Try to select from public.users
    const { data, error } = await supabase
        .from('users')
        .select('count', { count: 'exact', head: true });

    if (error) {
        console.log('❌ public.users table access failed:', error.message);
        // Error 404 means table not found usually (PGRST200 or similar)
        // Error 42P01: relation "public.users" does not exist
    } else {
        console.log('✅ public.users table exists!');
        console.log('   Row count:', data);
    }

    console.log('\n--- Checking public.profiles again ---');
    const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .limit(1);

    if (profileError) {
        console.log('❌ public.profiles check failed:', profileError.message);
    } else {
        console.log('✅ public.profiles exists.');
    }
}

checkUsersTable();
