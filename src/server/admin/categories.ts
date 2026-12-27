import "server-only";
import type { Sql } from "postgres";
import { getSql } from "../db";
import { slugify, uniqueSlug, type Errors } from "./products";

export type CategoryStatus = "visible" | "hidden" | "archived";
export type AdminCategory = { id: string; slug: string; name: string; hindiName: string; sort: number; status: CategoryStatus; products: number; live: number };

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export function parseCategoryForm(f: FormData): { ok: true; value: { name: string; hindiName: string } } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const name = text(f, "name");
  const hindiName = text(f, "hindiName");
  if (!name) errors.name = "Enter a name.";
  else if (name.length > 60) errors.name = "Keep the name under 60 characters.";
  if (hindiName.length > 60) errors.hindiName = "Keep this under 60 characters.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, hindiName } };
}

const mapRow = (r: Record<string, any>): AdminCategory => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
  id: String(r.id), slug: r.slug, name: r.name, hindiName: r.hindi_name, sort: r.sort, status: r.status, products: r.products, live: r.live,
});

/** All categories in shop order. `live` counts published products, the ones turning the category off would hide. */
export async function listAdminCategories(sql: Sql = getSql()): Promise<AdminCategory[]> {
  const rows = await sql`
    select c.id, c.slug, c.name, c.hindi_name, c.sort, c.status,
      (select count(*) from products p where p.category_id = c.id and p.status <> 'archived')::int as products,
      (select count(*) from products p where p.category_id = c.id and p.status = 'published')::int as live
    from categories c order by (c.status = 'archived'), c.sort, c.id`;
  return rows.map(mapRow);
}

export async function getAdminCategory(id: string, sql: Sql = getSql()): Promise<AdminCategory | null> {
  if (!/^\d{1,18}$/.test(id)) return null;
  return (await listAdminCategories(sql)).find((c) => c.id === id) ?? null;
}

export async function saveCategory(value: { name: string; hindiName: string }, id: string | undefined, sql: Sql = getSql()): Promise<{ ok: true; id: string } | { ok: false; errors: Errors }> {
  if (id) {
    if (!/^\d{1,18}$/.test(id)) return { ok: false, errors: { form: "That category no longer exists." } };
    const rows = await sql`update categories set name = ${value.name}, hindi_name = ${value.hindiName} where id = ${id} returning id`;
    return rows.length ? { ok: true, id } : { ok: false, errors: { form: "That category no longer exists." } };
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const slug = await uniqueSlug(sql, "categories", slugify(value.name, "category"));
      const [row] = await sql`
        insert into categories (slug, name, hindi_name, sort)
        values (${slug}, ${value.name}, ${value.hindiName}, (select coalesce(max(sort), 0) + 1 from categories)) returning id`;
      return { ok: true, id: String(row!.id) };
    } catch (e) {
      if ((e as { code?: string }).code !== "23505") throw e;
    }
  }
  return { ok: false, errors: { form: "Could not save. Try again." } };
}

/** Turn off (hidden), turn back on (visible) or archive. Products in the category leave the store at once because the store reads this status. */
export async function setCategoryStatus(id: string, status: CategoryStatus, sql: Sql = getSql()): Promise<{ ok: boolean; affected: number }> {
  if (!/^\d{1,18}$/.test(id)) return { ok: false, affected: 0 };
  const rows = await sql`update categories set status = ${status} where id = ${id} returning id`;
  if (!rows.length) return { ok: false, affected: 0 };
  const [n] = await sql`select count(*)::int as n from products where category_id = ${id} and status = 'published'`;
  return { ok: true, affected: n?.n ?? 0 };
}

/** Swaps this category with its neighbour among the not-archived ones, then renumbers so sort is always 1..n. */
export async function moveCategory(id: string, dir: "up" | "down", sql: Sql = getSql()): Promise<boolean> {
  if (!/^\d{1,18}$/.test(id)) return false;
  return sql.begin(async (tx) => {
    await tx`lock table categories in share row exclusive mode`;
    const rows = await tx`select id from categories where status <> 'archived' order by sort, id`;
    const ids = rows.map((r) => String(r.id));
    const i = ids.indexOf(id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return false;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    for (let k = 0; k < ids.length; k++) await tx`update categories set sort = ${k + 1} where id = ${ids[k]!}`;
    return true;
  });
}
