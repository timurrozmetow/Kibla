import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { seedAdmin } from "./db/seed.js";

async function main() {
  const app = await buildApp();

  // Сидируем администратора из .env (если ещё не создан).
  try {
    await seedAdmin();
  } catch (err) {
    app.log.error({ err }, "Не удалось засидить администратора");
  }

  try {
    await app.listen({ port: env.PORT, host: "0.0.0.0" });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }

  const shutdown = async () => {
    app.log.info("Завершение работы...");
    await app.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main();
