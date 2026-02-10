require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkSchema() {
    console.log('--- Checking Profiles Table Schema ---');

    // We can't query information_schema directly with supabase-js usually unless exposed
    // But we can try to infer it.

    // Alternative: try to select specific columns and see if it errors
    const columnsToCheck = ['id', 'email', 'name', 'phone', 'role', 'avatar_url'];

    // Try to select just one row with specific columns
    // If a column doesn't exist, PostgREST usually returns 400 Bad Request

    for (const col of columnsToCheck) {
        process.stdout.write(`Checking column '${col}'... `);
        const { error } = await supabase
            .from('profiles')
            .select(col)
            .limit(1);

        if (error) {
            if (error.code === 'PGRST100') { // 400 Bad Request usually
                console.log('❌ MISSING or Error:', error.message);
            } else {
                console.log(`❌ Error ${error.code}:`, error.message);
            }
        } else {
            console.log('✅ OK');
        }
    }

    console.log('\n--- Checking Wallets Table Schema ---');
    const walletCols = ['id', 'user_id', 'balance'];
    for (const col of walletCols) {
        process.stdout.write(`Checking column '${col}'... `);
        const { error } = await supabase
            .from('wallets')
            .select(col)
            .limit(1);

        if (error) {
            console.log('❌ MISSING or Error:', error.message);
        } else {
            console.log('✅ OK');
        }
    }
}

checkSchema();
