// PM2 конфигурация для API.
// Запуск из корня репозитория:  pm2 start deploy/ecosystem.config.cjs
// Перезапуск:                   pm2 reload kibla-api
// Логи:                         pm2 logs kibla-api
module.exports = {
  apps: [
    {
      name: "kibla-api",
      cwd: "./apps/api",
      script: "dist/server.js",
      // Конфигурация берётся из apps/api/.env (через dotenv внутри приложения).
      env: {
        NODE_ENV: "production",
      },
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "300M",
      // Подхватываем при перезагрузке VPS: pm2 startup && pm2 save
      watch: false,
    },
  ],
};
