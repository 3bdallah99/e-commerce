import { randomBytes } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

if (!existsSync(".env")) {
  copyFileSync(".env.example", ".env");
  console.log("Created .env from .env.example");
}

// Secrets are generated per computer, so none of them is in the repository.
const defaults = {
  BETTER_AUTH_SECRET: () => randomBytes(32).toString("hex"),
  BETTER_AUTH_URL: () => "http://localhost:3000",
  SEED_ADMIN_EMAIL: () => "admin@playvault.local",
  SEED_ADMIN_PASSWORD: () => randomBytes(12).toString("base64url"),
};

const before = readFileSync(".env", "utf8");
let env = before;

for (const [name, makeValue] of Object.entries(defaults)) {
  if (new RegExp(`^${name}=[ \\t]*\\S`, "m").test(env)) continue;
  const line = `${name}=${makeValue()}`;
  const empty = new RegExp(`^${name}=[ \\t]*$`, "m");
  if (empty.test(env)) env = env.replace(empty, line);
  else env = `${env}${env.endsWith("\n") ? "" : "\n"}${line}\n`;
}

if (env !== before) {
  writeFileSync(".env", env);
  console.log("Filled in the missing sign-in settings in .env");
}
