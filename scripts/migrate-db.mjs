import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const connectionString = process.env.POSTGRES_URL;

if (!connectionString) {
  console.error("Error: POSTGRES_URL environment variable is not set");
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function runMigration() {
  try {
    await client.connect();
    console.log("Connected to PostgreSQL");

    const schemaPath = path.join(__dirname, "01_create_schema.sql");
    const schemaContent = fs.readFileSync(schemaPath, "utf-8");

    // Execute the entire schema file
    await client.query(schemaContent);
    console.log("✓ Database schema created successfully!");

    await client.end();
  } catch (error) {
    console.error("Error during migration:", error.message);
    await client.end();
    process.exit(1);
  }
}

runMigration();
