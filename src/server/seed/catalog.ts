/**
 * The canonical sample store. This is the single source of truth: `apply.ts` writes it, and
 * `db/migrations/003_seed_catalog.sql` is generated from it (`npx tsx scripts/gen-seed-sql.mts`).
 * "Restore original store" must reset to exactly this data. All money is in paise.
 */

export type SeedCategory = { slug: string; name: string; hindiName: string; sort: number };
export type SeedSize = { label: string; grams: number; pricePaise: number; stock: number };
export type SeedProduct = {
  slug: string;
  category: string; // category slug
  name: string;
  hindiName: string;
  shortLine: string;
  description: string;
  ingredients: string;
  allergens: string;
  shelfLife: string;
  storage: string;
  spiceLevel: 0 | 1 | 2 | 3;
  /** Key for the drawn pack: `<id>:<shape>:<label style>:<accent colour>` (from design/packs.mjs, style "b"). */
  packArt: string;
  sizes: SeedSize[];
};
export type SeedDiscountCode = {
  code: string;
  kind: "percent" | "flat";
  value: number; // percent, or paise for flat
  minSubtotalPaise: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
};

const rs = (n: number) => n * 100;

export const categories: SeedCategory[] = [
  { slug: "pickles", name: "Pickles", hindiName: "अचार", sort: 1 },
  { slug: "chutneys", name: "Chutneys", hindiName: "चटनी", sort: 2 },
  { slug: "spices", name: "Spices", hindiName: "मसाले", sort: 3 },
  { slug: "snacks", name: "Snacks", hindiName: "नमकीन", sort: 4 },
];

const pickleStorage = "Keep in a cool, dry place. After opening, keep refrigerated and use a clean, dry spoon.";
const jarShelf = "12 months unopened; about 3 months in the fridge once opened.";

export const products: SeedProduct[] = [
  {
    slug: "raw-mango-pickle", category: "pickles", name: "Raw Mango Pickle", hindiName: "आम का अचार",
    shortLine: "Sun-cured green mango in mustard oil and whole spices.",
    description: "Firm raw mango cut into pieces, salted, dried in the sun and tossed with fennel, fenugreek and mustard in mustard oil. Tangy first, warm after.",
    ingredients: "Raw mango, mustard oil, salt, red chilli powder, fennel, fenugreek, turmeric, mustard seeds, asafoetida.",
    allergens: "Contains mustard. Made in a kitchen that also handles sesame and peanuts.",
    shelfLife: jarShelf, storage: pickleStorage, spiceLevel: 2, packArt: "mango:jar:b:#2E6B3A",
    sizes: [
      { label: "300 g", grams: 300, pricePaise: rs(320), stock: 40 },
      { label: "500 g", grams: 500, pricePaise: rs(500), stock: 25 },
      { label: "1 kg", grams: 1000, pricePaise: rs(920), stock: 12 },
    ],
  },
  {
    slug: "stuffed-red-chilli-pickle", category: "pickles", name: "Stuffed Red Chilli Pickle", hindiName: "भरवां मिर्च",
    shortLine: "Whole red chillies packed with a fennel and mustard filling.",
    description: "Thick red chillies slit and stuffed with roasted fennel, mustard and amchur, then left to mature in mustard oil. This one is properly hot.",
    ingredients: "Red chilli, mustard oil, salt, fennel, mustard seeds, dried mango powder, turmeric, fenugreek, asafoetida.",
    allergens: "Contains mustard. Made in a kitchen that also handles sesame and peanuts.",
    shelfLife: jarShelf, storage: pickleStorage, spiceLevel: 3, packArt: "chilli:jar:b:#C2301C",
    sizes: [
      { label: "300 g", grams: 300, pricePaise: rs(340), stock: 30 },
      { label: "500 g", grams: 500, pricePaise: rs(540), stock: 18 },
      { label: "1 kg", grams: 1000, pricePaise: rs(980), stock: 0 }, // sold out
    ],
  },
  {
    slug: "lime-ginger-pickle", category: "pickles", name: "Lime & Ginger Pickle", hindiName: "नींबू अदरक",
    shortLine: "Soft salted lime with ginger. Gentle and sharp.",
    description: "Limes cured in salt and sun until soft, with slivers of fresh ginger and a light dusting of spice. The mildest of our pickles.",
    ingredients: "Lime, ginger, sunflower oil, salt, black salt, cumin, black pepper, turmeric.",
    allergens: "No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.",
    shelfLife: jarShelf, storage: pickleStorage, spiceLevel: 1, packArt: "lime:jar:b:#8A9A1E",
    sizes: [
      { label: "300 g", grams: 300, pricePaise: rs(290), stock: 35 },
      { label: "500 g", grams: 500, pricePaise: rs(460), stock: 1 }, // last one
    ],
  },
  {
    slug: "garlic-pickle", category: "pickles", name: "Garlic Pickle", hindiName: "लहसुन का अचार",
    shortLine: "Whole garlic cloves in a spiced mustard oil masala.",
    description: "Peeled garlic cloves slow-cooked until mellow, then soaked in a masala of chilli, mustard and vinegar.",
    ingredients: "Garlic, mustard oil, vinegar, salt, red chilli powder, mustard seeds, fenugreek, turmeric.",
    allergens: "Contains mustard. Made in a kitchen that also handles sesame and peanuts.",
    shelfLife: jarShelf, storage: pickleStorage, spiceLevel: 2, packArt: "garlic:jar:b:#7A2E4D",
    sizes: [
      { label: "300 g", grams: 300, pricePaise: rs(330), stock: 22 },
      { label: "500 g", grams: 500, pricePaise: rs(520), stock: 14 },
    ],
  },
  {
    slug: "tamarind-date-chutney", category: "chutneys", name: "Tamarind & Date Chutney", hindiName: "इमली खजूर",
    shortLine: "Sweet and sour, the one for chaat and samosas.",
    description: "Tamarind pulp cooked down with dates and jaggery, finished with roasted cumin and a little ginger.",
    ingredients: "Tamarind, dates, jaggery, salt, roasted cumin, dry ginger, black salt, red chilli powder.",
    allergens: "No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.",
    shelfLife: "9 months unopened; about 6 weeks in the fridge once opened.",
    storage: "Keep in a cool, dry place. After opening, keep refrigerated.", spiceLevel: 1, packArt: "tamarind:squat:b:#5B2A1C",
    sizes: [
      { label: "250 g", grams: 250, pricePaise: rs(260), stock: 28 },
      { label: "500 g", grams: 500, pricePaise: rs(430), stock: 15 },
    ],
  },
  {
    slug: "sweet-mango-chutney", category: "chutneys", name: "Sweet Mango Chutney", hindiName: "मीठी कैरी",
    shortLine: "Slow-cooked raw mango, sweet and lightly spiced.",
    description: "Grated raw mango simmered with jaggery and a pinch of chilli until thick and glossy. Good with parathas and cheese.",
    ingredients: "Raw mango, jaggery, salt, red chilli powder, fennel, cumin, cardamom.",
    allergens: "No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.",
    shelfLife: "9 months unopened; about 6 weeks in the fridge once opened.",
    storage: "Keep in a cool, dry place. After opening, keep refrigerated.", spiceLevel: 1, packArt: "sweet:squat:b:#D9821A",
    sizes: [
      { label: "250 g", grams: 250, pricePaise: rs(280), stock: 3 },
      { label: "500 g", grams: 500, pricePaise: rs(460), stock: 20 },
    ],
  },
  {
    slug: "garam-masala", category: "spices", name: "Garam Masala", hindiName: "गरम मसाला",
    shortLine: "A warm blend of whole spices, roasted and ground in small lots.",
    description: "Cumin, coriander, cinnamon, cardamom, cloves and black pepper, dry-roasted and ground. Stir in near the end of cooking.",
    ingredients: "Coriander seed, cumin, black pepper, cinnamon, green cardamom, black cardamom, cloves, bay leaf, nutmeg, mace.",
    allergens: "No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.",
    shelfLife: "12 months from packing.", storage: "Keep the tin closed, away from heat, light and damp.",
    spiceLevel: 2, packArt: "garam:tin:b:#8C2F1B",
    sizes: [
      { label: "100 g", grams: 100, pricePaise: rs(240), stock: 45 },
      { label: "200 g", grams: 200, pricePaise: rs(440), stock: 20 },
      { label: "500 g", grams: 500, pricePaise: rs(1000), stock: 8 },
    ],
  },
  {
    slug: "ground-turmeric", category: "spices", name: "Ground Turmeric", hindiName: "हल्दी",
    shortLine: "Bright, earthy turmeric powder for everyday cooking.",
    description: "Dried turmeric roots, cleaned and ground fine. Used for colour and a mild earthy flavour in dal, vegetables and rice.",
    ingredients: "Turmeric.",
    allergens: "No allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.",
    shelfLife: "18 months from packing.", storage: "Keep the tin closed, away from heat, light and damp.",
    spiceLevel: 0, packArt: "haldi:tin:b:#D99A12",
    sizes: [
      { label: "150 g", grams: 150, pricePaise: rs(180), stock: 50 },
      { label: "300 g", grams: 300, pricePaise: rs(320), stock: 30 },
      { label: "1 kg", grams: 1000, pricePaise: rs(900), stock: 6 },
    ],
  },
  {
    slug: "masala-peanuts", category: "snacks", name: "Masala Peanuts", hindiName: "मसाला मूंगफली",
    shortLine: "Crunchy peanuts in a spiced gram flour coat.",
    description: "Peanuts coated in a gram flour and chilli batter and fried until crisp. A tea-time snack.",
    ingredients: "Peanuts, gram flour, rice flour, sunflower oil, salt, red chilli powder, ajwain, turmeric, black salt.",
    allergens: "Contains peanuts. Made in a kitchen that also handles mustard and sesame.",
    shelfLife: "4 months from packing.", storage: "Keep the pouch sealed in a cool, dry place. Eat within 2 weeks of opening.",
    spiceLevel: 2, packArt: "peanut:pouch:b:#B5401F",
    sizes: [
      { label: "200 g", grams: 200, pricePaise: rs(150), stock: 60 },
      { label: "400 g", grams: 400, pricePaise: rs(280), stock: 24 },
    ],
  },
  {
    slug: "banana-chips", category: "snacks", name: "Banana Chips", hindiName: "केले के चिप्स",
    shortLine: "Thin raw banana slices, fried in coconut oil and lightly salted.",
    description: "Raw bananas sliced thin, fried in coconut oil and finished with salt. Nothing else.",
    ingredients: "Raw banana, coconut oil, salt, turmeric.",
    allergens: "No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.",
    shelfLife: "4 months from packing.", storage: "Keep the pouch sealed in a cool, dry place. Eat within 2 weeks of opening.",
    spiceLevel: 0, packArt: "banana:pouch:b:#3E7A3A",
    sizes: [
      { label: "180 g", grams: 180, pricePaise: rs(160), stock: 55 },
      { label: "360 g", grams: 360, pricePaise: rs(290), stock: 26 },
    ],
  },
];

export type PinZone = { name: string; firstDigits: string[]; minDays: number; maxDays: number };

/** Settings rows, stored as JSON under these keys. */
export const settings: Record<string, unknown> = {
  free_delivery_min_paise: rs(999),
  delivery_fee_paise: rs(79),
  gift_boxes: [
    { key: "box-3", label: "Box of 3 jars", jars: 3, pricePaise: rs(120) },
    { key: "box-4", label: "Box of 4 jars", jars: 4, pricePaise: rs(150) },
  ],
  pin_zones: [
    { name: "North", firstDigits: ["1", "2"], minDays: 3, maxDays: 5 },
    { name: "West", firstDigits: ["3", "4"], minDays: 2, maxDays: 4 },
    { name: "South", firstDigits: ["5", "6"], minDays: 4, maxDays: 6 },
    { name: "East and North-east", firstDigits: ["7", "8"], minDays: 5, maxDays: 7 },
    { name: "Central", firstDigits: ["9", "0"], minDays: 4, maxDays: 6 },
  ] satisfies PinZone[],
};

export const discountCodes: SeedDiscountCode[] = [
  { code: "WELCOME10", kind: "percent", value: 10, minSubtotalPaise: rs(500), startsAt: null, endsAt: null, active: true },
  { code: "FLAT150", kind: "flat", value: rs(150), minSubtotalPaise: rs(1200), startsAt: null, endsAt: null, active: true },
  { code: "DIWALI20", kind: "percent", value: 20, minSubtotalPaise: rs(800), startsAt: "2025-10-01T00:00:00Z", endsAt: "2025-11-05T00:00:00Z", active: true },
];
