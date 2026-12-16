/**
 * Usage: npm run users:hash -- YourNewPassword
 * Prints a bcrypt hash to paste into private/users.json (passwordHash).
 */
import bcrypt from "bcryptjs";

async function main() {
  const password = process.argv[2];
  if (!password || password.length < 8) {
    console.error("Usage: npm run users:hash -- <password at least 8 chars>");
    process.exit(1);
  }
  console.log(await bcrypt.hash(password, 10));
}

main();
