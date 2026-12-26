import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderSeedSql } from "../src/server/seed/sql";

const file = join(process.cwd(), "db", "migrations", "003_seed_catalog.sql");
writeFileSync(file, renderSeedSql());
console.log(`Wrote ${file}`);
