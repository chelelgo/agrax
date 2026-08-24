#!/usr/bin/env bun

/**
 * Migration script to export data from Supabase and import to Neon
 * Run with: bun scripts/migrate-from-supabase.ts
 */

import { createClient } from "@supabase/supabase-js";
import { neon } from "@neondatabase/serverless";
import * as dotenv from "dotenv";

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!;
const NEON_DATABASE_URL = process.env.DATABASE_URL!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !NEON_DATABASE_URL) {
  console.error("Missing required environment variables:");
  console.error("  SUPABASE_URL");
  console.error("  SUPABASE_SERVICE_KEY");
  console.error("  DATABASE_URL (Neon)");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const sql = neon(NEON_DATABASE_URL);

async function exportTable(tableName: string): Promise<any[]> {
  console.log(`Exporting ${tableName}...`);
  const { data, error } = await supabase.from(tableName).select("*");
  if (error) throw error;
  console.log(`  Exported ${data?.length || 0} rows`);
  return data || [];
}

async function importTable(tableName: string, rows: any[]): Promise<void> {
  if (rows.length === 0) {
    console.log(`Skipping ${tableName} (no rows)`);
    return;
  }

  console.log(`Importing ${rows.length} rows to ${tableName}...`);
  
  // Build insert query
  const columns = Object.keys(rows[0]);
  const placeholders = rows.map((_, i) => 
    `(${columns.map((_, j) => `$${i * columns.length + j + 1}`).join(", ")})`
  ).join(", ");
  
  const values = rows.flatMap(row => columns.map(col => row[col]));
  
  const query = `
    INSERT INTO ${tableName} (${columns.join(", ")})
    VALUES ${placeholders}
    ON CONFLICT DO NOTHING
  `;
  
  try {
    await sql.unsafe(query, values);
    console.log(`  Imported successfully`);
  } catch (error) {
    console.error(`  Error importing ${tableName}:`, error);
    throw error;
  }
}

async function main() {
  console.log("Starting Supabase → Neon migration...\n");

  const tables = [
    "organizations",
    "profiles", 
    "organization_members",
    "user_roles",
  ];

  // Export all data
  const exportedData: Record<string, any[]> = {};
  for (const table of tables) {
    exportedData[table] = await exportTable(table);
  }

  console.log("\nImporting to Neon...\n");

  // Import in dependency order
  for (const table of tables) {
    await importTable(table, exportedData[table]);
  }

  console.log("\nMigration complete!");
  
  // Verify counts
  console.log("\nVerifying row counts...");
  for (const table of tables) {
    const result = await sql`SELECT COUNT(*) as count FROM ${sql(table)}`;
    console.log(`  ${table}: ${result[0].count} rows`);
  }
}

main().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});