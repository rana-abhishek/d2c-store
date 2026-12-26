-- GENERATED from src/server/seed/catalog.ts by scripts/gen-seed-sql.mts. Do not edit by hand.
-- First load of the sample store. A test fails if this file and the TypeScript data drift apart.

insert into categories (slug, name, hindi_name, sort, status) values ('pickles', 'Pickles', 'अचार', 1, 'visible')
  on conflict (slug) do update set name = excluded.name, hindi_name = excluded.hindi_name, sort = excluded.sort, status = 'visible';
insert into categories (slug, name, hindi_name, sort, status) values ('chutneys', 'Chutneys', 'चटनी', 2, 'visible')
  on conflict (slug) do update set name = excluded.name, hindi_name = excluded.hindi_name, sort = excluded.sort, status = 'visible';
insert into categories (slug, name, hindi_name, sort, status) values ('spices', 'Spices', 'मसाले', 3, 'visible')
  on conflict (slug) do update set name = excluded.name, hindi_name = excluded.hindi_name, sort = excluded.sort, status = 'visible';
insert into categories (slug, name, hindi_name, sort, status) values ('snacks', 'Snacks', 'नमकीन', 4, 'visible')
  on conflict (slug) do update set name = excluded.name, hindi_name = excluded.hindi_name, sort = excluded.sort, status = 'visible';

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('raw-mango-pickle', (select id from categories where slug = 'pickles'), 'Raw Mango Pickle', 'Sun-cured green mango in mustard oil and whole spices.', 'Firm raw mango cut into pieces, salted, dried in the sun and tossed with fennel, fenugreek and mustard in mustard oil. Tangy first, warm after.', 'Raw mango, mustard oil, salt, red chilli powder, fennel, fenugreek, turmeric, mustard seeds, asafoetida.',
    'Contains mustard. Made in a kitchen that also handles sesame and peanuts.', '12 months unopened; about 3 months in the fridge once opened.', 'Keep in a cool, dry place. After opening, keep refrigerated and use a clean, dry spoon.', 2, 'published', 'mango:jar:b:#2E6B3A')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'raw-mango-pickle'), '300 g', 300, 32000, 40, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'raw-mango-pickle'), '500 g', 500, 50000, 25, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'raw-mango-pickle'), '1 kg', 1000, 92000, 12, 2, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('stuffed-red-chilli-pickle', (select id from categories where slug = 'pickles'), 'Stuffed Red Chilli Pickle', 'Whole red chillies packed with a fennel and mustard filling.', 'Thick red chillies slit and stuffed with roasted fennel, mustard and amchur, then left to mature in mustard oil. This one is properly hot.', 'Red chilli, mustard oil, salt, fennel, mustard seeds, dried mango powder, turmeric, fenugreek, asafoetida.',
    'Contains mustard. Made in a kitchen that also handles sesame and peanuts.', '12 months unopened; about 3 months in the fridge once opened.', 'Keep in a cool, dry place. After opening, keep refrigerated and use a clean, dry spoon.', 3, 'published', 'chilli:jar:b:#C2301C')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'stuffed-red-chilli-pickle'), '300 g', 300, 34000, 30, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'stuffed-red-chilli-pickle'), '500 g', 500, 54000, 18, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'stuffed-red-chilli-pickle'), '1 kg', 1000, 98000, 0, 2, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('lime-ginger-pickle', (select id from categories where slug = 'pickles'), 'Lime & Ginger Pickle', 'Soft salted lime with ginger. Gentle and sharp.', 'Limes cured in salt and sun until soft, with slivers of fresh ginger and a light dusting of spice. The mildest of our pickles.', 'Lime, ginger, sunflower oil, salt, black salt, cumin, black pepper, turmeric.',
    'No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.', '12 months unopened; about 3 months in the fridge once opened.', 'Keep in a cool, dry place. After opening, keep refrigerated and use a clean, dry spoon.', 1, 'published', 'lime:jar:b:#8A9A1E')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'lime-ginger-pickle'), '300 g', 300, 29000, 35, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'lime-ginger-pickle'), '500 g', 500, 46000, 1, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('garlic-pickle', (select id from categories where slug = 'pickles'), 'Garlic Pickle', 'Whole garlic cloves in a spiced mustard oil masala.', 'Peeled garlic cloves slow-cooked until mellow, then soaked in a masala of chilli, mustard and vinegar.', 'Garlic, mustard oil, vinegar, salt, red chilli powder, mustard seeds, fenugreek, turmeric.',
    'Contains mustard. Made in a kitchen that also handles sesame and peanuts.', '12 months unopened; about 3 months in the fridge once opened.', 'Keep in a cool, dry place. After opening, keep refrigerated and use a clean, dry spoon.', 2, 'published', 'garlic:jar:b:#7A2E4D')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'garlic-pickle'), '300 g', 300, 33000, 22, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'garlic-pickle'), '500 g', 500, 52000, 14, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('tamarind-date-chutney', (select id from categories where slug = 'chutneys'), 'Tamarind & Date Chutney', 'Sweet and sour, the one for chaat and samosas.', 'Tamarind pulp cooked down with dates and jaggery, finished with roasted cumin and a little ginger.', 'Tamarind, dates, jaggery, salt, roasted cumin, dry ginger, black salt, red chilli powder.',
    'No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.', '9 months unopened; about 6 weeks in the fridge once opened.', 'Keep in a cool, dry place. After opening, keep refrigerated.', 1, 'published', 'tamarind:squat:b:#5B2A1C')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'tamarind-date-chutney'), '250 g', 250, 26000, 28, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'tamarind-date-chutney'), '500 g', 500, 43000, 15, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('sweet-mango-chutney', (select id from categories where slug = 'chutneys'), 'Sweet Mango Chutney', 'Slow-cooked raw mango, sweet and lightly spiced.', 'Grated raw mango simmered with jaggery and a pinch of chilli until thick and glossy. Good with parathas and cheese.', 'Raw mango, jaggery, salt, red chilli powder, fennel, cumin, cardamom.',
    'No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.', '9 months unopened; about 6 weeks in the fridge once opened.', 'Keep in a cool, dry place. After opening, keep refrigerated.', 1, 'published', 'sweet:squat:b:#D9821A')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'sweet-mango-chutney'), '250 g', 250, 28000, 3, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'sweet-mango-chutney'), '500 g', 500, 46000, 20, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('garam-masala', (select id from categories where slug = 'spices'), 'Garam Masala', 'A warm blend of whole spices, roasted and ground in small lots.', 'Cumin, coriander, cinnamon, cardamom, cloves and black pepper, dry-roasted and ground. Stir in near the end of cooking.', 'Coriander seed, cumin, black pepper, cinnamon, green cardamom, black cardamom, cloves, bay leaf, nutmeg, mace.',
    'No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.', '12 months from packing.', 'Keep the tin closed, away from heat, light and damp.', 2, 'published', 'garam:tin:b:#8C2F1B')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'garam-masala'), '100 g', 100, 24000, 45, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'garam-masala'), '200 g', 200, 44000, 20, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'garam-masala'), '500 g', 500, 100000, 8, 2, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('ground-turmeric', (select id from categories where slug = 'spices'), 'Ground Turmeric', 'Bright, earthy turmeric powder for everyday cooking.', 'Dried turmeric roots, cleaned and ground fine. Used for colour and a mild earthy flavour in dal, vegetables and rice.', 'Turmeric.',
    'No allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.', '18 months from packing.', 'Keep the tin closed, away from heat, light and damp.', 0, 'published', 'haldi:tin:b:#D99A12')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'ground-turmeric'), '150 g', 150, 18000, 50, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'ground-turmeric'), '300 g', 300, 32000, 30, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'ground-turmeric'), '1 kg', 1000, 90000, 6, 2, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('masala-peanuts', (select id from categories where slug = 'snacks'), 'Masala Peanuts', 'Crunchy peanuts in a spiced gram flour coat.', 'Peanuts coated in a gram flour and chilli batter and fried until crisp. A tea-time snack.', 'Peanuts, gram flour, rice flour, sunflower oil, salt, red chilli powder, ajwain, turmeric, black salt.',
    'Contains peanuts. Made in a kitchen that also handles mustard and sesame.', '4 months from packing.', 'Keep the pouch sealed in a cool, dry place. Eat within 2 weeks of opening.', 2, 'published', 'peanut:pouch:b:#B5401F')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'masala-peanuts'), '200 g', 200, 15000, 60, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'masala-peanuts'), '400 g', 400, 28000, 24, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values ('banana-chips', (select id from categories where slug = 'snacks'), 'Banana Chips', 'Thin raw banana slices, fried in coconut oil and lightly salted.', 'Raw bananas sliced thin, fried in coconut oil and finished with salt. Nothing else.', 'Raw banana, coconut oil, salt, turmeric.',
    'No major allergens in the recipe. Made in a kitchen that also handles mustard, sesame and peanuts.', '4 months from packing.', 'Keep the pouch sealed in a cool, dry place. Eat within 2 weeks of opening.', 0, 'published', 'banana:pouch:b:#3E7A3A')
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'banana-chips'), '180 g', 180, 16000, 55, 0, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = 'banana-chips'), '360 g', 360, 29000, 26, 1, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;

insert into settings (key, value) values ('free_delivery_min_paise', '99900'::jsonb)
  on conflict (key) do update set value = excluded.value;
insert into settings (key, value) values ('delivery_fee_paise', '7900'::jsonb)
  on conflict (key) do update set value = excluded.value;
insert into settings (key, value) values ('gift_boxes', '[{"key":"box-3","label":"Box of 3 jars","jars":3,"pricePaise":12000},{"key":"box-4","label":"Box of 4 jars","jars":4,"pricePaise":15000}]'::jsonb)
  on conflict (key) do update set value = excluded.value;
insert into settings (key, value) values ('pin_zones', '[{"name":"North","firstDigits":["1","2"],"minDays":3,"maxDays":5},{"name":"West","firstDigits":["3","4"],"minDays":2,"maxDays":4},{"name":"South","firstDigits":["5","6"],"minDays":4,"maxDays":6},{"name":"East and North-east","firstDigits":["7","8"],"minDays":5,"maxDays":7},{"name":"Central","firstDigits":["9","0"],"minDays":4,"maxDays":6}]'::jsonb)
  on conflict (key) do update set value = excluded.value;

insert into discount_codes (code, kind, value, min_subtotal_paise, starts_at, ends_at, active)
  values ('WELCOME10', 'percent', 10, 50000, null, null, true)
  on conflict (code) do update set kind = excluded.kind, value = excluded.value, min_subtotal_paise = excluded.min_subtotal_paise,
    starts_at = excluded.starts_at, ends_at = excluded.ends_at, active = excluded.active;
insert into discount_codes (code, kind, value, min_subtotal_paise, starts_at, ends_at, active)
  values ('FLAT150', 'flat', 15000, 120000, null, null, true)
  on conflict (code) do update set kind = excluded.kind, value = excluded.value, min_subtotal_paise = excluded.min_subtotal_paise,
    starts_at = excluded.starts_at, ends_at = excluded.ends_at, active = excluded.active;
insert into discount_codes (code, kind, value, min_subtotal_paise, starts_at, ends_at, active)
  values ('DIWALI20', 'percent', 20, 80000, '2025-10-01T00:00:00Z'::timestamptz, '2025-11-05T00:00:00Z'::timestamptz, true)
  on conflict (code) do update set kind = excluded.kind, value = excluded.value, min_subtotal_paise = excluded.min_subtotal_paise,
    starts_at = excluded.starts_at, ends_at = excluded.ends_at, active = excluded.active;
