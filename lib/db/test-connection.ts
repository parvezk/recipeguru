import { config } from "dotenv";
config({ path: ".env.local" });

import { connectionInfo, providerLabel, withConnection } from "./db";

async function testConnection() {
  const { host, database } = connectionInfo();
  console.log(`🔌 Connecting to ${providerLabel}...`);
  console.log(`   Host: ${host}`);
  console.log(`   Database: ${database}`);

  const row = await withConnection(async (client) => {
    const result = await client.query("SELECT NOW() as time, current_database() as db");
    return result.rows[0];
  });

  console.log(`\n✅ Connected successfully!`);
  console.log(`   Database: ${row.db}`);
  console.log(`   Server time: ${row.time}`);
  process.exit(0);
}

testConnection().catch((err) => {
  console.error("\n❌ Connection failed:", err.message);
  process.exit(1);
});
