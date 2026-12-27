import postgres from "postgres";
import { checkPassword, hashPassword } from "../src/server/auth/password";
import { checkEmail, checkName, cleanEmail, cleanText } from "../src/server/auth/validate";
import { insertOwner, OwnerExistsError } from "../src/server/admin/owner";

const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) fail("Set DATABASE_URL (or MIGRATION_DATABASE_URL) first.");
if (!process.stdin.isTTY) fail("Run this in a terminal: it asks for the password without showing it.");

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** Reads one line. With `hidden`, nothing is echoed. Never logs what was typed. */
function ask(prompt: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(prompt);
    let value = "";
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\u0003") { process.stdout.write("\n"); process.exit(130); }
        if (ch === "\r" || ch === "\n") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.off("data", onData);
          process.stdout.write("\n");
          return resolve(value);
        }
        if (ch === "\u007f" || ch === "\b") {
          if (value.length) { value = value.slice(0, -1); if (!hidden) process.stdout.write("\b \b"); }
        } else if (ch >= " ") {
          value += ch;
          if (!hidden) process.stdout.write(ch);
        }
      }
    };
    process.stdin.on("data", onData);
  });
}

const forceAdd = process.argv.includes("--force-add");
const sql = postgres(url!, { prepare: false, max: 1 });
try {
  const email = cleanEmail(await ask("Owner email: "));
  const emailError = checkEmail(email);
  if (emailError) fail(emailError);
  const name = cleanText(await ask("Owner name: "));
  const nameError = checkName(name);
  if (nameError) fail(nameError);
  const password = await ask("Password (hidden, at least 10 characters): ", true);
  const passwordError = checkPassword(password);
  if (passwordError) fail(passwordError);
  if ((await ask("Repeat password: ", true)) !== password) fail("The two passwords differ.");
  await insertOwner(sql, { email, name, passwordHash: await hashPassword(password), forceAdd });
  console.log(`Owner created for ${email}. Log in at /admin/login.`);
} catch (e) {
  if (e instanceof OwnerExistsError) fail(e.message);
  throw e instanceof Error ? new Error(e.message) : e;
} finally {
  await sql.end();
}
