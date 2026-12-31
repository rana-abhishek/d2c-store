import { sampleOrders, sampleShoppers, SHOPPER_AGE_MIN, type SampleOrder } from "./sample";

const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const ago = (min: number | null) => (min === null ? "null" : `now() - interval '${min} minutes'`);
const nullable = (s: string | null) => (s === null ? "null" : q(s));

function orderSql(o: SampleOrder): string {
  const lines = o.items.map((i) =>
    `    (${q(i.slug)}, ${q(i.label)}, ${q(i.productName)}, ${i.unitPaise}, ${i.qty}, ${i.giftGroup ?? "null"}, ${nullable(i.giftBoxLabel)}, ${i.giftBoxPaise ?? "null"}, ${nullable(i.giftBoxNote)})`,
  );
  const a = o.address;
  return `with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select ${q(o.orderNumber)}, s.id, s.email, ${q(a.phone)}, ${q(a.recipient)}, ${q(a.line1)}, ${q(a.line2)}, ${q(a.city)}, ${q(a.state)}, ${q(a.pin)},
    ${q(o.status)}, ${q(o.method)}, ${nullable(o.paymentRef)}, ${o.subtotalPaise}, ${o.discountPaise}, ${o.deliveryPaise}, ${o.totalPaise}, ${nullable(o.discountCode)},
    ${ago(o.createdMin)}, ${ago(o.placedMin)}, ${ago(o.packedMin)}, ${ago(o.shippedMin)}, ${ago(o.deliveredMin)}, ${ago(o.cancelledMin)}, ${ago(o.paymentFailedMin)}
  from shoppers s where s.email = ${q(o.shopperEmail)} and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
${lines.join(",\n")}
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;`;
}

/** Renders the sample shoppers, addresses and orders as plain SQL. Output is deterministic. Never touches existing rows. */
export function renderSampleSql(): string {
  const out: string[] = [
    "-- GENERATED from src/server/seed/sample.ts by scripts/gen-seed-sql.mts. Do not edit by hand.",
    "-- Fictional shoppers, addresses and orders (emails @example.com, no passwords, order numbers SM-xxxx).",
    "-- Adds rows only: orders attach only to shoppers this file created (seed_role is set), and every insert is `on conflict do nothing`, and stock and discount counters are not touched.",
    "-- A test fails if this file and the TypeScript data drift apart.",
    "",
    "alter table shoppers add column seed_role text check (seed_role in ('sample_shopper', 'fixture'));",
    "create unique index shoppers_one_sample_shopper_key on shoppers (seed_role) where seed_role = 'sample_shopper';",
    "",
    sampleRowsSql(),
  ];
  return out.join("\n");
}

/** Only the row inserts (no schema change), so "Restore original store" runs the very same statements as migration 007. */
export function sampleRowsSql(): string {
  const out: string[] = [];
  for (const s of sampleShoppers) {
    const rows = s.addresses.map(
      (a, i) => `    (${q(a.recipient)}, ${q(a.phone)}, ${q(a.line1)}, ${q(a.line2)}, ${q(a.city)}, ${q(a.state)}, ${q(a.pin)}, ${i === 0})`,
    );
    out.push(`with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values (${q(s.email)}, ${q(s.name)}, ${q(s.phone)}, null, ${q(s.role)}, ${ago(SHOPPER_AGE_MIN)})
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
${rows.join(",\n")}
) as v (recipient, phone, line1, line2, city, state, pin, is_default);`, "");
  }
  for (const o of sampleOrders) out.push(orderSql(o), "");
  return out.join("\n");
}
