import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing required environment variables:");
  console.error(
    "NEXT_PUBLIC_SUPABASE_URL:",
    supabaseUrl ? "set" : "missing"
  );
  console.error(
    "SUPABASE_SERVICE_ROLE_KEY:",
    serviceRoleKey ? "set" : "missing"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function runMigration() {
  try {
    const schemaPath = path.join(__dirname, "01_create_schema.sql");
    const schemaContent = fs.readFileSync(schemaPath, "utf-8");

    // Split into individual statements by semicolon and comment handling
    const statements = schemaContent
      .split(";")
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0 && !stmt.startsWith("--"));

    console.log(`\nStarting migration with ${statements.length} statements...\n`);

    let successCount = 0;
    let skipCount = 0;
    let errorCount = 0;

    // Use the admin API to execute raw SQL
    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      const stmtPreview = stmt.substring(0, 60).replace(/\n/g, " ");

      try {
        const { error, data } = await supabase.rpc("sql_execute", {
          query: stmt + ";",
        });

        if (error) {
          if (
            error.message.includes("already exists") ||
            error.message.includes("duplicate key")
          ) {
            console.log(`⊘ Skipped [${i + 1}/${statements.length}]: ${stmtPreview}`);
            skipCount++;
          } else {
            console.error(
              `✗ Error [${i + 1}/${statements.length}]: ${stmtPreview}`
            );
            console.error(`  ${error.message}`);
            errorCount++;
          }
        } else {
          console.log(`✓ Success [${i + 1}/${statements.length}]: ${stmtPreview}`);
          successCount++;
        }
      } catch (err) {
        console.error(
          `✗ Exception [${i + 1}/${statements.length}]: ${stmtPreview}`
        );
        console.error(`  ${err.message}`);
        errorCount++;
      }
    }

    console.log(
      `\n✓ Migration complete! Success: ${successCount}, Skipped: ${skipCount}, Errors: ${errorCount}`
    );

    if (errorCount === 0) {
      console.log("\nDatabase schema ready for HireBoard!");
    } else {
      console.log(
        "\nNote: Some statements failed. Check your Supabase console for manual fixes if needed."
      );
    }
  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exit(1);
  }
}

runMigration();
