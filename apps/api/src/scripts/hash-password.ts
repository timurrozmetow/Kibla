import bcrypt from "bcryptjs";

/**
 * Утилита для генерации bcrypt-хэша пароля администратора.
 * Использование: npm run hash -- 'мойпароль'
 */
const password = process.argv[2];

if (!password) {
  console.error("Использование: npm run hash -- '<пароль>'");
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
console.log("\nДобавьте в .env:\n");
console.log(`ADMIN_PASSWORD_HASH="${hash}"\n`);
