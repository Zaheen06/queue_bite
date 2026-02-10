require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkPublicUsers() {
    console.log('--- Checking public.users columns ---');
    const cols = ['id', 'email', 'name', 'password', 'role', 'phone', 'address'];

    for (const col of cols) {
        process.stdout.write(`Checking column '${col}'... `);
        const { error } = await supabase
            .from('users')
            .select(col)
            .limit(1);

        if (error) {
            console.log('❌ MISSING or Error:', error.message);
        } else {
            console.log('✅ OK');
        }
    }
}

checkPublicUsers();
