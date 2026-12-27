import type { Sql } from "postgres";

export type Fixture = { orderNumber: string; sizeId: string };

/** Inserts an order straight into the tables (checkout may not exist yet). One item of `qty` of the first size unless `sizeId` is given. */
export async function insertOrder(
  sql: Sql,
  o: { number: string; shopperId?: string | null; status?: string; phone?: string; qty?: number; sizeId: string; code?: string | null; gift?: boolean },
): Promise<void> {
  const status = o.status ?? "placed";
  const [row] = await sql`
    insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_city, ship_state, ship_pin, status,
      payment_method, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code, placed_at, packed_at)
    values (${o.number}, ${o.shopperId ?? null}, 'a@example.com', ${o.phone ?? "+91 90000 00001"}, 'Meera Joshi', '12 Example Road', 'Pune', 'Maharashtra', '411001',
      ${status}, 'upi', 40000, 5000, 6000, 41000, ${o.code ?? null}, now(), ${status === "packed" ? sql`now()` : null})
    returning id`;
  await sql`insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise)
    values (${row!.id}, ${o.sizeId}, 'Raw Mango Pickle', '300 g', 20000, ${o.qty ?? 2}, ${o.gift ? 1 : null}, ${o.gift ? "Gift box of 3" : null}, ${o.gift ? 90000 : null})`;
}
