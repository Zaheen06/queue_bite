require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function debugMinimal() {
    console.log('--- Attempting Minimal Signup ---');
    const email = `minimal-${Date.now()}@example.com`;
    const password = 'password123';

    // Try without any metadata first
    const { data, error } = await supabase.auth.signUp({
        email,
        password
    });

    if (error) {
        console.error('❌ Minimal Signup failed:', error);
    } else {
        console.log('✅ Minimal Signup succeeded:', data.user?.id);
    }
}

debugMinimal();
