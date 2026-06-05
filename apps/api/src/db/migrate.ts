import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { env } from "../config/env.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationsFolder = resolve(__dirname, "../../drizzle");

async function main() {
  // multipleStatements нужен миграциям drizzle на MySQL.
  const connection = await mysql.createConnection({
    uri: env.DATABASE_URL,
    multipleStatements: true,
  });
  const db = drizzle(connection);

  console.log("⏳ Применяю миграции из", migrationsFolder);
  await migrate(db, { migrationsFolder });
  console.log("✅ Миграции применены");

  await connection.end();
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Ошибка миграции:", err);
  process.exit(1);
});
