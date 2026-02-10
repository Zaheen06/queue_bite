require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase URL or Service Role Key in .env');
    // Don't exit process here strictly, maybe just warn, but for backend logic it's critical.
}

const supabase = createClient(supabaseUrl, supabaseServiceKey || 'placeholder');

module.exports = supabase;
