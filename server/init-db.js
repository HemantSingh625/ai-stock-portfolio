require('dotenv').config();
const { Client } = require('pg');
const fs = require('fs');

async function initDB() {
    const client = new Client({
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        // Connect to default 'postgres' database to ensure we can run queries
        database: process.env.DB_NAME || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        port: process.env.DB_PORT || 5432,
    });

    try {
        await client.connect();
        const schema = fs.readFileSync('schema.sql', 'utf8');
        await client.query(schema);
        console.log("✅ Database schema applied successfully!");
    } catch (err) {
        console.error("❌ Failed to initialize database:", err.message);
        console.log("Ensure PostgreSQL is running and credentials in server/.env are correct.");
    } finally {
        await client.end();
    }
}

initDB();
