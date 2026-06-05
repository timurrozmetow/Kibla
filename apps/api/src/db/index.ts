import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { env } from "../config/env.js";
import * as schema from "./schema.js";

// Пул соединений переиспользуется на всё время жизни процесса.
export const pool = mysql.createPool({
  uri: env.DATABASE_URL,
  // Drizzle сам формирует SQL; включаем поддержку нескольких выражений
  // только для миграций (там используется отдельное соединение).
  connectionLimit: 10,
});

export const db = drizzle(pool, { schema, mode: "default" });

export type DB = typeof db;
export { schema };
