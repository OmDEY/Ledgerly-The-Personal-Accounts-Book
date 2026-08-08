const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const pg = require('pg');
const dotenv = require('dotenv');
dotenv.config();

// Create PostgreSQL connection pool
const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
});

// Pass driver adapter to PrismaClient
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
    try {
        await prisma.$connect();
        console.log("✅ Connected to PostgreSQL with Prisma");
    } catch (error) {
        console.error("❌ Connection failed:", error);
    }
}

main();

module.exports = prisma;