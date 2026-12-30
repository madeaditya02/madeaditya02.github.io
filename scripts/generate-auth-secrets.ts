import { randomBytes } from "crypto";
import { hash } from "bcryptjs";

async function main() {
  const password = process.argv[2];

  if (!password) {
    console.error('Usage: npm run auth:secrets -- "your-admin-password"');
    process.exit(1);
  }

  const sessionSecret = randomBytes(48).toString("base64url");
  const passwordHash = await hash(password, 12);

  console.log("Add these values to .env.local:\n");
  console.log(`SESSION_SECRET="${sessionSecret}"`);
  console.log(`ADMIN_PASSWORD_HASH="${passwordHash.replaceAll("$", "\\$")}"`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
