import { migrate } from "drizzle-orm/postgres-js/migrator";

import { db, sqlClient } from "../src/lib/db";

async function main() {
  console.log("Running migrations...");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrations applied.");
  await sqlClient.end();
}

main().catch(async (error) => {
  console.error(error);
  await sqlClient.end();
  process.exit(1);
});
