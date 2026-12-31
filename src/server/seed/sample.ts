/**
 * Sample shoppers, addresses and orders for the demo store. Pure data, no database access.
 * `db/migrations/007_sample_shoppers_orders.sql` is generated from it (`npx tsx scripts/gen-seed-sql.mts`).
 *
 * Everything here is fictional and cannot belong to a real person:
 * - emails end in @example.com and no shopper has a password, so nobody can log in as them;
 * - phone numbers have 10 digits starting with 5 (real Indian mobiles start with 6 to 9; the app's own address
 *   validator, `normalizePhone`, rejects them, which is the point);
 * - order numbers start with "SM-", which the live generator (`KL-` plus 6 digits) never produces.
 * Dates are offsets (minutes before the migration runs), never fixed dates.
 */
import { categories, discountCodes, products, settings } from "./catalog";

export type SampleAddress = { recipient: string; phone: string; line1: string; line2: string; city: string; state: string; pin: string };
export type SampleShopper = {
  key: string;
  email: string;
  name: string;
  phone: string;
  role: "sample_shopper" | "fixture";
  addresses: SampleAddress[]; // the first one is the default
};
export type OrderStatus = "pending_payment" | "placed" | "packed" | "shipped" | "delivered" | "cancelled" | "payment_failed";
export type PaymentMethod = "upi" | "card" | "netbanking" | "cod";
export type SampleItem = {
  slug: string;
  label: string;
  productName: string;
  unitPaise: number;
  qty: number;
  giftGroup: number | null;
  giftBoxLabel: string | null;
  giftBoxPaise: number | null;
  giftBoxNote: string | null;
};
export type SampleOrder = {
  orderNumber: string;
  shopperEmail: string;
  address: SampleAddress;
  status: OrderStatus;
  method: PaymentMethod;
  paymentRef: string | null;
  subtotalPaise: number;
  discountPaise: number;
  deliveryPaise: number;
  totalPaise: number;
  discountCode: string | null;
  /** Minutes before seeding. Timestamps that do not apply to the status are null. */
  createdMin: number;
  placedMin: number | null;
  packedMin: number | null;
  shippedMin: number | null;
  deliveredMin: number | null;
  cancelledMin: number | null;
  paymentFailedMin: number | null;
  items: SampleItem[];
};

const DAY = 24 * 60;
const HOUR = 60;

const addr = (recipient: string, phone: string, line1: string, line2: string, city: string, state: string, pin: string): SampleAddress => ({
  recipient, phone, line1, line2, city, state, pin,
});

export const sampleShoppers: SampleShopper[] = [
  {
    key: "sample", email: "sample.shopper@example.com", name: "Sample Shopper", phone: "5000000001", role: "sample_shopper",
    addresses: [
      addr("Sample Shopper", "5000000001", "14 Example Lane", "Near Sample Park", "Pune", "Maharashtra", "411001"),
      addr("Sample Shopper", "5000000001", "7 Imaginary Heights, Flat 3B", "", "Bengaluru", "Karnataka", "560001"),
    ],
  },
  { key: "asha", email: "asha.demo@example.com", name: "Asha Demo", phone: "5000000002", role: "fixture",
    addresses: [addr("Asha Demo", "5000000002", "21 Fictional Road", "", "Mumbai", "Maharashtra", "400001")] },
  { key: "bharat", email: "bharat.demo@example.com", name: "Bharat Demo", phone: "5000000003", role: "fixture",
    addresses: [addr("Bharat Demo", "5000000003", "3 Make-Believe Marg", "Sector 9", "Gurugram", "Haryana", "122001"), addr("Bharat Demo", "5000000003", "88 Pretend Street", "", "New Delhi", "Delhi", "110001")] },
  { key: "chitra", email: "chitra.demo@example.com", name: "Chitra Demo", phone: "5000000004", role: "fixture",
    addresses: [addr("Chitra Demo", "5000000004", "5 Sample Colony", "", "Chennai", "Tamil Nadu", "600001")] },
  { key: "dev", email: "dev.demo@example.com", name: "Dev Demo", phone: "5000000005", role: "fixture",
    addresses: [addr("Dev Demo", "5000000005", "42 Placeholder Path", "Opposite Test Garden", "Jaipur", "Rajasthan", "302001")] },
  { key: "esha", email: "esha.demo@example.com", name: "Esha Demo", phone: "5000000006", role: "fixture",
    addresses: [addr("Esha Demo", "5000000006", "9 Notional Nagar", "", "Hyderabad", "Telangana", "500001"), addr("Esha Demo", "5000000006", "16 Unreal Enclave", "Block C", "Kolkata", "West Bengal", "700001")] },
  { key: "farhan", email: "farhan.demo@example.com", name: "Farhan Demo", phone: "5000000007", role: "fixture",
    addresses: [addr("Farhan Demo", "5000000007", "27 Test Bazaar Road", "", "Lucknow", "Uttar Pradesh", "226001")] },
  { key: "gauri", email: "gauri.demo@example.com", name: "Gauri Demo", phone: "5000000008", role: "fixture",
    addresses: [addr("Gauri Demo", "5000000008", "61 Dummy Gardens", "", "Ahmedabad", "Gujarat", "380001")] },
  { key: "harsh", email: "harsh.demo@example.com", name: "Harsh Demo", phone: "5000000009", role: "fixture",
    addresses: [addr("Harsh Demo", "5000000009", "12 Imaginary Chowk", "Behind Sample Mall", "Bhopal", "Madhya Pradesh", "462001")] },
  { key: "indu", email: "indu.demo@example.com", name: "Indu Demo", phone: "5000000010", role: "fixture",
    addresses: [addr("Indu Demo", "5000000010", "30 Example Backwaters", "", "Kochi", "Kerala", "682001"), addr("Indu Demo", "5000000010", "4 Mock Hill Road", "", "Thiruvananthapuram", "Kerala", "695001")] },
  { key: "jai", email: "jai.demo@example.com", name: "Jai Demo", phone: "5000000011", role: "fixture",
    addresses: [addr("Jai Demo", "5000000011", "75 Fictive Complex", "", "Patna", "Bihar", "800001")] },
];

// ---------------------------------------------------------------------------------------------
// Orders. Written as a compact table, then priced with the app's money rules.
// ---------------------------------------------------------------------------------------------

/** "slug|size label|qty" for one plain line. */
type Line = readonly [slug: string, label: string, qty: number];
type Gift = { box: string; jars: readonly string[]; note?: string };
type Spec = {
  shopper: string;
  status: OrderStatus;
  method: PaymentMethod;
  ageDays: number; // how long ago it was created
  hour: number; // extra hours on top of ageDays, so orders do not all land at the same time of day
  address?: number; // index into the shopper's addresses
  code?: string;
  lines: Line[];
  gift?: Gift;
};

const L = (slug: string, label: string, qty = 1): Line => [slug, label, qty];

const specs: Spec[] = [
  // The sample shopper: 6 orders in different statuses and payment methods.
  { shopper: "sample", status: "delivered", method: "upi", ageDays: 38, hour: 5, lines: [L("raw-mango-pickle", "500 g"), L("masala-peanuts", "200 g", 2)] },
  { shopper: "sample", status: "delivered", method: "card", ageDays: 22, hour: 3, code: "WELCOME10", lines: [L("garam-masala", "200 g"), L("tamarind-date-chutney", "250 g", 2), L("banana-chips", "180 g")] },
  { shopper: "sample", status: "shipped", method: "netbanking", ageDays: 6, hour: 7, address: 1, lines: [L("lime-ginger-pickle", "300 g", 2), L("ground-turmeric", "150 g")] },
  { shopper: "sample", status: "packed", method: "cod", ageDays: 3, hour: 2, lines: [L("garlic-pickle", "500 g"), L("sweet-mango-chutney", "500 g")] },
  { shopper: "sample", status: "placed", method: "upi", ageDays: 1, hour: 4, address: 1, code: "FLAT150", lines: [L("raw-mango-pickle", "1 kg"), L("masala-peanuts", "400 g", 2), L("garam-masala", "500 g")] },
  { shopper: "sample", status: "cancelled", method: "card", ageDays: 12, hour: 6, lines: [L("stuffed-red-chilli-pickle", "300 g")] },
  // Other shoppers.
  { shopper: "asha", status: "delivered", method: "upi", ageDays: 41, hour: 1, lines: [L("raw-mango-pickle", "300 g", 2), L("banana-chips", "360 g", 2)] },
  { shopper: "asha", status: "delivered", method: "cod", ageDays: 25, hour: 9, lines: [L("ground-turmeric", "300 g"), L("garam-masala", "100 g", 2)] },
  { shopper: "asha", status: "placed", method: "card", ageDays: 2, hour: 1, code: "WELCOME10", lines: [L("sweet-mango-chutney", "250 g", 2), L("masala-peanuts", "200 g", 3)] },
  { shopper: "bharat", status: "delivered", method: "netbanking", ageDays: 33, hour: 8, gift: { box: "box-3", jars: ["raw-mango-pickle", "lime-ginger-pickle", "tamarind-date-chutney"], note: "Happy anniversary!" }, lines: [] },
  { shopper: "bharat", status: "shipped", method: "upi", ageDays: 5, hour: 3, address: 1, lines: [L("garlic-pickle", "300 g", 3), L("ground-turmeric", "1 kg")] },
  { shopper: "bharat", status: "payment_failed", method: "card", ageDays: 4, hour: 6, lines: [L("garam-masala", "500 g", 2)] },
  { shopper: "chitra", status: "delivered", method: "upi", ageDays: 30, hour: 2, lines: [L("tamarind-date-chutney", "500 g"), L("banana-chips", "180 g", 2), L("masala-peanuts", "200 g")] },
  { shopper: "chitra", status: "cancelled", method: "upi", ageDays: 17, hour: 4, lines: [L("lime-ginger-pickle", "500 g")] },
  { shopper: "chitra", status: "packed", method: "card", ageDays: 2, hour: 7, code: "FLAT150", lines: [L("stuffed-red-chilli-pickle", "500 g", 2), L("garlic-pickle", "300 g"), L("ground-turmeric", "300 g")] },
  { shopper: "dev", status: "delivered", method: "cod", ageDays: 36, hour: 6, lines: [L("masala-peanuts", "400 g", 2), L("banana-chips", "360 g")] },
  { shopper: "dev", status: "pending_payment", method: "netbanking", ageDays: 0, hour: 1, lines: [L("garam-masala", "200 g"), L("sweet-mango-chutney", "500 g")] },
  { shopper: "dev", status: "shipped", method: "cod", ageDays: 7, hour: 5, lines: [L("raw-mango-pickle", "500 g"), L("tamarind-date-chutney", "250 g")] },
  { shopper: "esha", status: "delivered", method: "card", ageDays: 28, hour: 3, address: 1, code: "WELCOME10", lines: [L("raw-mango-pickle", "300 g"), L("lime-ginger-pickle", "300 g"), L("garlic-pickle", "300 g")] },
  { shopper: "esha", status: "placed", method: "upi", ageDays: 0, hour: 5, lines: [L("banana-chips", "180 g", 2), L("masala-peanuts", "200 g", 2)] },
  { shopper: "esha", status: "payment_failed", method: "netbanking", ageDays: 9, hour: 2, lines: [L("stuffed-red-chilli-pickle", "300 g", 2)] },
  { shopper: "farhan", status: "delivered", method: "upi", ageDays: 20, hour: 7, gift: { box: "box-4", jars: ["stuffed-red-chilli-pickle", "garlic-pickle", "sweet-mango-chutney", "tamarind-date-chutney"], note: "For Eid, with love." }, lines: [L("masala-peanuts", "200 g")] },
  { shopper: "farhan", status: "cancelled", method: "cod", ageDays: 14, hour: 1, lines: [L("ground-turmeric", "150 g", 2)] },
  { shopper: "gauri", status: "delivered", method: "netbanking", ageDays: 40, hour: 4, lines: [L("garam-masala", "500 g"), L("ground-turmeric", "1 kg")] },
  { shopper: "gauri", status: "shipped", method: "card", ageDays: 4, hour: 8, lines: [L("sweet-mango-chutney", "500 g", 2), L("raw-mango-pickle", "500 g")] },
  { shopper: "gauri", status: "pending_payment", method: "upi", ageDays: 1, hour: 6, lines: [L("lime-ginger-pickle", "300 g")] },
  { shopper: "harsh", status: "delivered", method: "cod", ageDays: 26, hour: 5, lines: [L("masala-peanuts", "200 g", 4), L("banana-chips", "180 g", 2)] },
  { shopper: "harsh", status: "packed", method: "upi", ageDays: 2, hour: 3, lines: [L("garlic-pickle", "500 g"), L("tamarind-date-chutney", "500 g")] },
  { shopper: "indu", status: "delivered", method: "card", ageDays: 35, hour: 2, address: 1, lines: [L("raw-mango-pickle", "1 kg"), L("stuffed-red-chilli-pickle", "300 g")] },
  { shopper: "indu", status: "delivered", method: "upi", ageDays: 15, hour: 6, code: "WELCOME10", lines: [L("sweet-mango-chutney", "250 g", 3), L("banana-chips", "360 g")] },
  { shopper: "indu", status: "placed", method: "cod", ageDays: 1, hour: 2, lines: [L("lime-ginger-pickle", "300 g"), L("garam-masala", "100 g")] },
  { shopper: "jai", status: "delivered", method: "netbanking", ageDays: 31, hour: 3, lines: [L("garam-masala", "200 g", 2), L("masala-peanuts", "400 g")] },
  { shopper: "jai", status: "shipped", method: "upi", ageDays: 8, hour: 4, lines: [L("tamarind-date-chutney", "250 g"), L("ground-turmeric", "300 g", 2)] },
  { shopper: "jai", status: "payment_failed", method: "card", ageDays: 11, hour: 7, lines: [L("raw-mango-pickle", "300 g")] },
  { shopper: "jai", status: "cancelled", method: "upi", ageDays: 19, hour: 5, code: "FLAT150", lines: [L("garam-masala", "500 g", 2), L("garlic-pickle", "500 g")] },
];

const productBySlug = new Map(products.map((p) => [p.slug, p]));
const categoryOf = new Map(categories.map((c) => [c.slug, c]));

function sizeOf(slug: string, label: string) {
  const size = productBySlug.get(slug)?.sizes.find((s) => s.label === label);
  if (!size) throw new Error(`Sample data: unknown product size ${slug} / ${label}`);
  return size;
}

/** The rules of `priceCart` (src/server/cart.ts) and `discountAmount` (src/server/discount.ts), on seed data. A test checks both agree. */
function price(subtotal: number, code: string | null): { discount: number; delivery: number; total: number } {
  let discount = 0;
  if (code) {
    const c = discountCodes.find((d) => d.code === code);
    if (!c) throw new Error(`Sample data: unknown code ${code}`);
    if (!c.active || c.startsAt || c.endsAt) throw new Error(`Sample data: ${code} must be a code with no date window`);
    if (subtotal < c.minSubtotalPaise) throw new Error(`Sample data: ${code} needs a subtotal of at least ${c.minSubtotalPaise}, got ${subtotal}`);
    discount = c.kind === "percent" ? Math.floor((subtotal * c.value) / 100) : Math.min(c.value, subtotal);
  }
  const free = subtotal - discount >= (settings.free_delivery_min_paise as number);
  const delivery = free ? 0 : (settings.delivery_fee_paise as number);
  return { discount, delivery, total: subtotal - discount + delivery };
}

const refSuffix = (n: number) => (n * 7919 + 1013).toString(36).toUpperCase().padStart(4, "0").slice(-4);

function build(spec: Spec, index: number): SampleOrder {
  const shopper = sampleShoppers.find((s) => s.key === spec.shopper);
  if (!shopper) throw new Error(`Sample data: unknown shopper ${spec.shopper}`);
  const address = shopper.addresses[spec.address ?? 0];
  if (!address) throw new Error(`Sample data: ${spec.shopper} has no address ${spec.address}`);

  const items: SampleItem[] = spec.lines.map(([slug, label, qty]) => ({
    slug, label, productName: productBySlug.get(slug)!.name, unitPaise: sizeOf(slug, label).pricePaise, qty,
    giftGroup: null, giftBoxLabel: null, giftBoxPaise: null, giftBoxNote: null,
  }));
  let subtotal = items.reduce((sum, i) => sum + i.unitPaise * i.qty, 0);
  if (spec.gift) {
    const box = (settings.gift_boxes as { key: string; label: string; jars: number; pricePaise: number }[]).find((b) => b.key === spec.gift!.box);
    if (!box || box.jars !== spec.gift.jars.length) throw new Error(`Sample data: bad gift box ${spec.gift.box}`);
    // Same rule as the app: each jar is its product's smallest in-stock size, and pickles and chutneys only.
    const jars = spec.gift.jars.map((slug) => {
      const p = productBySlug.get(slug)!;
      if (!["pickles", "chutneys"].includes(categoryOf.get(p.category)!.slug)) throw new Error(`Sample data: ${slug} cannot go in a gift box`);
      return { slug, size: [...p.sizes].filter((s) => s.stock > 0).sort((a, b) => a.grams - b.grams)[0]! , name: p.name };
    });
    const boxPaise = jars.reduce((sum, j) => sum + j.size.pricePaise, box.pricePaise);
    jars.forEach((j, i) => items.push({
      slug: j.slug, label: j.size.label, productName: j.name, unitPaise: j.size.pricePaise, qty: 1, giftGroup: 1,
      giftBoxLabel: i === 0 ? box.label : null, giftBoxPaise: i === 0 ? boxPaise : null, giftBoxNote: i === 0 ? (spec.gift!.note ?? null) : null,
    }));
    subtotal += boxPaise;
  }

  const code = spec.code ?? null;
  const { discount, delivery, total } = price(subtotal, code);
  const createdMin = spec.ageDays * DAY + spec.hour * HOUR;
  // Each step happens a little after the one before it, and never in the future.
  const step = (from: number, gapMin: number): number => {
    const at = from - gapMin;
    if (at < 0) throw new Error(`Sample data: order ${index + 1} (${spec.status}) is too new for its status`);
    return at;
  };
  const placed = ["pending_payment", "payment_failed"].includes(spec.status) ? null : step(createdMin, 3);
  const packed = placed !== null && ["packed", "shipped", "delivered"].includes(spec.status) ? step(placed, 20 * HOUR) : null;
  const shipped = packed !== null && ["shipped", "delivered"].includes(spec.status) ? step(packed, 26 * HOUR) : null;
  const delivered = shipped !== null && spec.status === "delivered" ? step(shipped, 60 * HOUR) : null;
  const cancelled = placed !== null && spec.status === "cancelled" ? step(placed, 5 * HOUR) : null;
  const failed = spec.status === "payment_failed" ? step(createdMin, 1) : null;

  return {
    orderNumber: `SM-${String(index + 1).padStart(4, "0")}`,
    shopperEmail: shopper.email,
    address,
    status: spec.status,
    method: spec.method,
    paymentRef: spec.status === "pending_payment" ? null : `SIM-${spec.method.toUpperCase()}-${refSuffix(index)}`,
    subtotalPaise: subtotal,
    discountPaise: discount,
    deliveryPaise: delivery,
    totalPaise: total,
    discountCode: code,
    createdMin, placedMin: placed, packedMin: packed, shippedMin: shipped, deliveredMin: delivered, cancelledMin: cancelled, paymentFailedMin: failed,
    items,
  };
}

export const sampleOrders: SampleOrder[] = specs.map(build);

/** Shoppers are "created" before their first order. */
export const SHOPPER_AGE_MIN = 45 * DAY;
