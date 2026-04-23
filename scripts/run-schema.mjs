import { createClient } from "@supabase/supabase-js";
import fs from "fs";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing Supabase environment variables");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function runSchema() {
  try {
    const schema = fs.readFileSync("scripts/01_create_schema.sql", "utf-8");
    const statements = schema
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    console.log(`Running ${statements.length} SQL statements...`);

    for (const stmt of statements) {
      const { error } = await supabase.rpc("execute_sql", { sql: stmt });
      if (error && error.message.includes("does not exist")) {
        console.log(`Skipping (already exists): ${stmt.substring(0, 50)}...`);
      } else if (error) {
        console.error("Error executing SQL:", error);
      } else {
        console.log(`✓ Executed: ${stmt.substring(0, 50)}...`);
      }
    }

    console.log("Schema migration completed!");
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

runSchema();
