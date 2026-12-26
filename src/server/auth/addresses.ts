import "server-only";
import type { Sql } from "postgres";
import { getSql } from "../db";
import type { AddressInput } from "./validate";

export const ADDRESS_MAX = 10;
export type Address = AddressInput & { id: string; isDefault: boolean };

const toAddress = (r: Record<string, unknown>): Address => ({
  id: String(r.id),
  recipient: r.recipient as string,
  phone: r.phone as string,
  line1: r.line1 as string,
  line2: r.line2 as string,
  city: r.city as string,
  state: r.state as string,
  pin: r.pin as string,
  isDefault: r.is_default as boolean,
});

const cols = "id, recipient, phone, line1, line2, city, state, pin, is_default";

export async function listAddresses(shopperId: string, sql: Sql = getSql()): Promise<Address[]> {
  const rows = await sql.unsafe(`select ${cols} from addresses where shopper_id = $1 order by is_default desc, id`, [shopperId]);
  return rows.map(toAddress);
}

/** Only returns the address when it belongs to this shopper. */
export async function getAddress(shopperId: string, id: string, sql: Sql = getSql()): Promise<Address | null> {
  if (!/^\d{1,18}$/.test(id)) return null;
  const rows = await sql.unsafe(`select ${cols} from addresses where shopper_id = $1 and id = $2`, [shopperId, id]);
  return rows[0] ? toAddress(rows[0]) : null;
}

/** Adds an address. The first one becomes the default. Returns false when the shopper is at the limit. */
export async function addAddress(shopperId: string, a: AddressInput, sql: Sql = getSql()): Promise<boolean> {
  return sql.begin(async (tx) => {
    // Lock the shopper row so two adds at once cannot both pass the limit check.
    await tx`select id from shoppers where id = ${shopperId} for update`;
    const [counted] = await tx`select count(*)::int as n from addresses where shopper_id = ${shopperId}`;
    const n = Number(counted?.n);
    if (n >= ADDRESS_MAX) return false;
    await tx`
      insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
      values (${shopperId}, ${a.recipient}, ${a.phone}, ${a.line1}, ${a.line2}, ${a.city}, ${a.state}, ${a.pin}, ${n === 0})`;
    return true;
  });
}

export async function updateAddress(shopperId: string, id: string, a: AddressInput, sql: Sql = getSql()): Promise<boolean> {
  if (!/^\d{1,18}$/.test(id)) return false;
  const rows = await sql`
    update addresses set recipient = ${a.recipient}, phone = ${a.phone}, line1 = ${a.line1}, line2 = ${a.line2},
      city = ${a.city}, state = ${a.state}, pin = ${a.pin}
    where id = ${id} and shopper_id = ${shopperId} returning id`;
  return rows.length > 0;
}

export async function setDefaultAddress(shopperId: string, id: string, sql: Sql = getSql()): Promise<boolean> {
  if (!/^\d{1,18}$/.test(id)) return false;
  return sql.begin(async (tx) => {
    const found = await tx`select id from addresses where id = ${id} and shopper_id = ${shopperId} for update`;
    if (!found.length) return false;
    await tx`update addresses set is_default = (id = ${id}) where shopper_id = ${shopperId}`;
    return true;
  });
}

/** Deletes an address. If it was the default, the oldest remaining one takes over. */
export async function deleteAddress(shopperId: string, id: string, sql: Sql = getSql()): Promise<boolean> {
  if (!/^\d{1,18}$/.test(id)) return false;
  return sql.begin(async (tx) => {
    const rows = await tx`delete from addresses where id = ${id} and shopper_id = ${shopperId} returning is_default`;
    if (!rows.length) return false;
    if (rows[0]?.is_default) {
      await tx`
        update addresses set is_default = true
        where id = (select id from addresses where shopper_id = ${shopperId} order by id limit 1)`;
    }
    return true;
  });
}
