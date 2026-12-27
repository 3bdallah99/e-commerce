import { randomBytes } from "node:crypto";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  readFileSync,
} from "node:fs";

if (!existsSync(".env")) {
  copyFileSync(".env.example", ".env");
  console.log("Created .env from .env.example");
}

const currentEnv = readFileSync(".env", "utf8");
const additions = [];

if (!/^BETTER_AUTH_SECRET=/m.test(currentEnv)) {
  additions.push(`BETTER_AUTH_SECRET=${randomBytes(32).toString("hex")}`);
}
if (!/^BETTER_AUTH_URL=/m.test(currentEnv)) {
  additions.push("BETTER_AUTH_URL=http://localhost:3000");
}
if (!/^SEED_ADMIN_EMAIL=/m.test(currentEnv)) {
  additions.push("SEED_ADMIN_EMAIL=admin@playvault.local");
}
if (!/^SEED_ADMIN_PASSWORD=/m.test(currentEnv)) {
  additions.push("SEED_ADMIN_PASSWORD=PlayVaultAdmin2026!");
}

if (additions.length > 0) {
  const prefix = currentEnv.endsWith("\n") ? "" : "\n";
  appendFileSync(".env", `${prefix}${additions.join("\n")}\n`);
  console.log("Updated .env with Better Auth configuration");
}
