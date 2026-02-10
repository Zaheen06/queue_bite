const { Client } = require('pg');

const config = {
    user: 'postgres.xlxpuxwoagbgrncpurus',
    password: 'Johnsnow@786',
    host: 'aws-1-ap-south-1.pooler.supabase.com',
    port: 6543,
    database: 'postgres',
    ssl: { rejectUnauthorized: false }
};

const client = new Client(config);

async function inspect() {
    try {
        await client.connect();
        console.log('Connected to aws-1-ap-south-1.pooler.supabase.com:6543');

        const tables = ['profiles', 'wallets'];

        for (const table of tables) {
            console.log(`\n--- Columns for ${table} ---`);
            const res = await client.query(`
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = $1
            ORDER BY ordinal_position;
        `, [table]);

            res.rows.forEach(row => {
                console.log(`${row.column_name} (${row.data_type}) nullable: ${row.is_nullable}, default: ${row.column_default}`);
            });
        }

        await client.end();
    } catch (err) {
        console.error('Error connecting to aws-1:', err.message);

        // Try direct connection if pooler fails? No, keep focus on pooler first.
        // Try aws-0 fallback
        if (config.host.includes('aws-1')) {
            console.log("Retrying with aws-0...");
            config.host = 'aws-0-ap-south-1.pooler.supabase.com';
            const client2 = new Client(config);
            try {
                await client2.connect();
                console.log('Connected to aws-0-ap-south-1.pooler.supabase.com:6543');

                for (const table of tables) {
                    console.log(`\n--- Columns for ${table} ---`);
                    const res = await client2.query(`
                        SELECT column_name, data_type, is_nullable, column_default
                        FROM information_schema.columns 
                        WHERE table_schema = 'public' AND table_name = $1
                        ORDER BY ordinal_position;
                    `, [table]);

                    res.rows.forEach(row => {
                        console.log(`${row.column_name} (${row.data_type}) nullable: ${row.is_nullable}, default: ${row.column_default}`);
                    });
                }
                await client2.end();
            } catch (err2) {
                console.error('Error connecting to aws-0:', err2.message);
            }
        }
    }
}

inspect();
