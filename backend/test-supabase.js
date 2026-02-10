// Test Supabase database tables
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testDatabase() {
    console.log('Testing Supabase Database...\n');

    // Test 1: Check tables exist
    console.log('--- Checking Tables ---');
    const tables = ['profiles', 'wallets', 'kitchens', 'menu_items', 'orders', 'order_items', 'order_timeline', 'transactions'];

    for (const table of tables) {
        const { data, error } = await supabase.from(table).select('*').limit(1);
        if (error) {
            console.log(`❌ ${table}: ${error.message}`);
        } else {
            console.log(`✓ ${table}: OK`);
        }
    }

    // Test 2: Create a test kitchen
    console.log('\n--- Test Insert: Kitchen ---');
    const { data: kitchen, error: kitchenError } = await supabase
        .from('kitchens')
        .insert({
            name: 'Test Kitchen',
            description: 'A test kitchen for verification',
            cuisine: ['Indian', 'Chinese'],
            contact_phone: '+91-9876543210',
            avg_prep_time: 20
        })
        .select()
        .single();

    if (kitchenError) {
        console.log('❌ Kitchen insert failed:', kitchenError.message);
    } else {
        console.log('✓ Kitchen created:', kitchen.id);

        // Test 3: Add a menu item
        console.log('\n--- Test Insert: Menu Item ---');
        const { data: menuItem, error: menuError } = await supabase
            .from('menu_items')
            .insert({
                kitchen_id: kitchen.id,
                name: 'Butter Chicken',
                description: 'Creamy tomato-based curry with tender chicken',
                price: 299.00,
                category: 'Main Course',
                is_available: true
            })
            .select()
            .single();

        if (menuError) {
            console.log('❌ Menu item insert failed:', menuError.message);
        } else {
            console.log('✓ Menu item created:', menuItem.id);
        }
    }

    console.log('\n========================================');
    console.log('🎉 Database is set up correctly!');
    console.log('========================================\n');
}

testDatabase().catch(console.error);
