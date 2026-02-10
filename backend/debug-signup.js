require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function debugSignup() {
    console.log('--- Debugging Signup and Profiles Table ---');

    // 1. Check Profiles Table Schema by inserting a dummy row
    console.log('\n1. Attempting to insert into public.profiles (Bypassing Auth Trigger)...');

    const dummyId = '00000000-0000-0000-0000-000000000000'; // Invalid format for uuid? usually ok if uuid
    // actually let's use a random uuid
    const crypto = require('crypto');
    const testId = crypto.randomUUID();

    const { data, error } = await supabase
        .from('profiles')
        .insert({
            id: testId,
            name: 'Test User',
            email: `test-${Date.now()}@example.com`,
            role: 'user',
            phone: '1234567890'
        })
        .select();

    if (error) {
        console.error('❌ Insert into profiles failed:', error);
        // This gives us a clue about column mismatches
    } else {
        console.log('✅ Insert into profiles succeeded:', data);
        // Clean up
        await supabase.from('profiles').delete().eq('id', testId);
    }

    // 2. Try actual signup
    console.log('\n2. Attempting Auth Signup...');
    const email = `debug-${Date.now()}@example.com`;
    const password = 'password123';

    const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                name: 'Debug User',
                phone: '5555555555'
            }
        }
    });

    if (authError) {
        console.error('❌ Auth Signup failed:', authError);
    } else {
        console.log('✅ Auth Signup succeeded:', authData.user?.id);

        // Check if profile was created by trigger
        if (authData.user) {
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', authData.user.id)
                .single();

            if (profileError || !profile) {
                console.error('❌ Profile missing (Trigger failed?):', profileError);

                // If missing, try to create it manually to save the day
                console.log('   Attempting manual profile creation as fallback...');
                const { error: manualError } = await supabase
                    .from('profiles')
                    .insert({
                        id: authData.user.id,
                        email: email,
                        name: 'Debug User',
                        phone: '5555555555',
                        role: 'user'
                    });

                if (manualError) console.error('   ❌ Manual fallback failed:', manualError);
                else console.log('   ✅ Manual fallback succeeded');
            } else {
                console.log('✅ Profile found (Trigger worked):', profile);
            }
        }
    }
}

debugSignup();
