import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderSampleSql } from "../src/server/seed/sample-sql";
import { renderSeedSql } from "../src/server/seed/sql";

const dir = join(process.cwd(), "db", "migrations");
for (const [name, sql] of [["003_seed_catalog.sql", renderSeedSql()], ["007_sample_shoppers_orders.sql", renderSampleSql()]] as const) {
  writeFileSync(join(dir, name), sql);
  console.log(`Wrote ${join(dir, name)}`);
}
