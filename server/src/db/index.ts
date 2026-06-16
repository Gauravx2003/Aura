import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema/index.js';
import * as dotenv from 'dotenv';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error('❌ DATABASE_URL environment variable is missing inside the application entry point.');
}

// Create a persistent, reusable connection pool for the live Express server
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

// Export the db instance coupled to our compiled schema definitions
export const db = drizzle(pool, { schema });