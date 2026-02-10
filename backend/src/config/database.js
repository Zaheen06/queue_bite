const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

const connectDB = async () => {
    try {
        // Test connection
        const { data, error } = await supabase.from('profiles').select('count').limit(1);
        if (error) throw error;

        console.log('✅ Supabase Connected');
    } catch (error) {
        console.error('❌ Supabase connection error:', error.message);
        process.exit(1);
    }
};

module.exports = { supabase, connectDB };
