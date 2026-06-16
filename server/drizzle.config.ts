import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';
dotenv.config();

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './src/db/migrations',
  dialect: 'postgresql', // Replacement for the old driver: 'pg' property
  dbCredentials: {
    url: process.env.DATABASE_URL!, // Changed from connectionString to url
  },
  verbose: true,
  strict: true,
});