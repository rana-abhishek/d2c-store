-- GENERATED from src/server/seed/sample.ts by scripts/gen-seed-sql.mts. Do not edit by hand.
-- Fictional shoppers, addresses and orders (emails @example.com, no passwords, order numbers SM-xxxx).
-- Adds rows only: orders attach only to shoppers this file created (seed_role is set), and every insert is `on conflict do nothing`, and stock and discount counters are not touched.
-- A test fails if this file and the TypeScript data drift apart.

alter table shoppers add column seed_role text check (seed_role in ('sample_shopper', 'fixture'));
create unique index shoppers_one_sample_shopper_key on shoppers (seed_role) where seed_role = 'sample_shopper';

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('sample.shopper@example.com', 'Sample Shopper', '5000000001', null, 'sample_shopper', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Sample Shopper', '5000000001', '14 Example Lane', 'Near Sample Park', 'Pune', 'Maharashtra', '411001', true),
    ('Sample Shopper', '5000000001', '7 Imaginary Heights, Flat 3B', '', 'Bengaluru', 'Karnataka', '560001', false)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('asha.demo@example.com', 'Asha Demo', '5000000002', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Asha Demo', '5000000002', '21 Fictional Road', '', 'Mumbai', 'Maharashtra', '400001', true)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('bharat.demo@example.com', 'Bharat Demo', '5000000003', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Bharat Demo', '5000000003', '3 Make-Believe Marg', 'Sector 9', 'Gurugram', 'Haryana', '122001', true),
    ('Bharat Demo', '5000000003', '88 Pretend Street', '', 'New Delhi', 'Delhi', '110001', false)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('chitra.demo@example.com', 'Chitra Demo', '5000000004', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Chitra Demo', '5000000004', '5 Sample Colony', '', 'Chennai', 'Tamil Nadu', '600001', true)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('dev.demo@example.com', 'Dev Demo', '5000000005', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Dev Demo', '5000000005', '42 Placeholder Path', 'Opposite Test Garden', 'Jaipur', 'Rajasthan', '302001', true)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('esha.demo@example.com', 'Esha Demo', '5000000006', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Esha Demo', '5000000006', '9 Notional Nagar', '', 'Hyderabad', 'Telangana', '500001', true),
    ('Esha Demo', '5000000006', '16 Unreal Enclave', 'Block C', 'Kolkata', 'West Bengal', '700001', false)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('farhan.demo@example.com', 'Farhan Demo', '5000000007', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Farhan Demo', '5000000007', '27 Test Bazaar Road', '', 'Lucknow', 'Uttar Pradesh', '226001', true)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('gauri.demo@example.com', 'Gauri Demo', '5000000008', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Gauri Demo', '5000000008', '61 Dummy Gardens', '', 'Ahmedabad', 'Gujarat', '380001', true)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('harsh.demo@example.com', 'Harsh Demo', '5000000009', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Harsh Demo', '5000000009', '12 Imaginary Chowk', 'Behind Sample Mall', 'Bhopal', 'Madhya Pradesh', '462001', true)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('indu.demo@example.com', 'Indu Demo', '5000000010', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Indu Demo', '5000000010', '30 Example Backwaters', '', 'Kochi', 'Kerala', '682001', true),
    ('Indu Demo', '5000000010', '4 Mock Hill Road', '', 'Thiruvananthapuram', 'Kerala', '695001', false)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with s as (
  insert into shoppers (email, name, phone, password_hash, seed_role, created_at)
  values ('jai.demo@example.com', 'Jai Demo', '5000000011', null, 'fixture', now() - interval '64800 minutes')
  on conflict do nothing
  returning id
)
insert into addresses (shopper_id, recipient, phone, line1, line2, city, state, pin, is_default)
select s.id, v.* from s cross join (values
    ('Jai Demo', '5000000011', '75 Fictive Complex', '', 'Patna', 'Bihar', '800001', true)
) as v (recipient, phone, line1, line2, city, state, pin, is_default);

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0001', s.id, s.email, '5000000001', 'Sample Shopper', '14 Example Lane', 'Near Sample Park', 'Pune', 'Maharashtra', '411001',
    'delivered', 'upi', 'SIM-UPI-00S5', 80000, 0, 7900, 87900, null,
    now() - interval '55020 minutes', now() - interval '55017 minutes', now() - interval '53817 minutes', now() - interval '52257 minutes', now() - interval '48657 minutes', null, null
  from shoppers s where s.email = 'sample.shopper@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('raw-mango-pickle', '500 g', 'Raw Mango Pickle', 50000, 1, null, null, null, null),
    ('masala-peanuts', '200 g', 'Masala Peanuts', 15000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0002', s.id, s.email, '5000000001', 'Sample Shopper', '14 Example Lane', 'Near Sample Park', 'Pune', 'Maharashtra', '411001',
    'delivered', 'card', 'SIM-CARD-06W4', 112000, 11200, 0, 100800, 'WELCOME10',
    now() - interval '31860 minutes', now() - interval '31857 minutes', now() - interval '30657 minutes', now() - interval '29097 minutes', now() - interval '25497 minutes', null, null
  from shoppers s where s.email = 'sample.shopper@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garam-masala', '200 g', 'Garam Masala', 44000, 1, null, null, null, null),
    ('tamarind-date-chutney', '250 g', 'Tamarind & Date Chutney', 26000, 2, null, null, null, null),
    ('banana-chips', '180 g', 'Banana Chips', 16000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0003', s.id, s.email, '5000000001', 'Sample Shopper', '7 Imaginary Heights, Flat 3B', '', 'Bengaluru', 'Karnataka', '560001',
    'shipped', 'netbanking', 'SIM-NETBANKING-0D03', 76000, 0, 7900, 83900, null,
    now() - interval '9060 minutes', now() - interval '9057 minutes', now() - interval '7857 minutes', now() - interval '6297 minutes', null, null, null
  from shoppers s where s.email = 'sample.shopper@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('lime-ginger-pickle', '300 g', 'Lime & Ginger Pickle', 29000, 2, null, null, null, null),
    ('ground-turmeric', '150 g', 'Ground Turmeric', 18000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0004', s.id, s.email, '5000000001', 'Sample Shopper', '14 Example Lane', 'Near Sample Park', 'Pune', 'Maharashtra', '411001',
    'packed', 'cod', 'SIM-COD-0J42', 98000, 0, 7900, 105900, null,
    now() - interval '4440 minutes', now() - interval '4437 minutes', now() - interval '3237 minutes', null, null, null, null
  from shoppers s where s.email = 'sample.shopper@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garlic-pickle', '500 g', 'Garlic Pickle', 52000, 1, null, null, null, null),
    ('sweet-mango-chutney', '500 g', 'Sweet Mango Chutney', 46000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0005', s.id, s.email, '5000000001', 'Sample Shopper', '7 Imaginary Heights, Flat 3B', '', 'Bengaluru', 'Karnataka', '560001',
    'placed', 'upi', 'SIM-UPI-0P81', 248000, 15000, 0, 233000, 'FLAT150',
    now() - interval '1680 minutes', now() - interval '1677 minutes', null, null, null, null, null
  from shoppers s where s.email = 'sample.shopper@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('raw-mango-pickle', '1 kg', 'Raw Mango Pickle', 92000, 1, null, null, null, null),
    ('masala-peanuts', '400 g', 'Masala Peanuts', 28000, 2, null, null, null, null),
    ('garam-masala', '500 g', 'Garam Masala', 100000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0006', s.id, s.email, '5000000001', 'Sample Shopper', '14 Example Lane', 'Near Sample Park', 'Pune', 'Maharashtra', '411001',
    'cancelled', 'card', 'SIM-CARD-0VC0', 34000, 0, 7900, 41900, null,
    now() - interval '17640 minutes', now() - interval '17637 minutes', null, null, null, now() - interval '17337 minutes', null
  from shoppers s where s.email = 'sample.shopper@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('stuffed-red-chilli-pickle', '300 g', 'Stuffed Red Chilli Pickle', 34000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0007', s.id, s.email, '5000000002', 'Asha Demo', '21 Fictional Road', '', 'Mumbai', 'Maharashtra', '400001',
    'delivered', 'upi', 'SIM-UPI-11FZ', 122000, 0, 0, 122000, null,
    now() - interval '59100 minutes', now() - interval '59097 minutes', now() - interval '57897 minutes', now() - interval '56337 minutes', now() - interval '52737 minutes', null, null
  from shoppers s where s.email = 'asha.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('raw-mango-pickle', '300 g', 'Raw Mango Pickle', 32000, 2, null, null, null, null),
    ('banana-chips', '360 g', 'Banana Chips', 29000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0008', s.id, s.email, '5000000002', 'Asha Demo', '21 Fictional Road', '', 'Mumbai', 'Maharashtra', '400001',
    'delivered', 'cod', 'SIM-COD-17JY', 80000, 0, 7900, 87900, null,
    now() - interval '36540 minutes', now() - interval '36537 minutes', now() - interval '35337 minutes', now() - interval '33777 minutes', now() - interval '30177 minutes', null, null
  from shoppers s where s.email = 'asha.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('ground-turmeric', '300 g', 'Ground Turmeric', 32000, 1, null, null, null, null),
    ('garam-masala', '100 g', 'Garam Masala', 24000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0009', s.id, s.email, '5000000002', 'Asha Demo', '21 Fictional Road', '', 'Mumbai', 'Maharashtra', '400001',
    'placed', 'card', 'SIM-CARD-1DNX', 101000, 10100, 7900, 98800, 'WELCOME10',
    now() - interval '2940 minutes', now() - interval '2937 minutes', null, null, null, null, null
  from shoppers s where s.email = 'asha.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('sweet-mango-chutney', '250 g', 'Sweet Mango Chutney', 28000, 2, null, null, null, null),
    ('masala-peanuts', '200 g', 'Masala Peanuts', 15000, 3, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0010', s.id, s.email, '5000000003', 'Bharat Demo', '3 Make-Believe Marg', 'Sector 9', 'Gurugram', 'Haryana', '122001',
    'delivered', 'netbanking', 'SIM-NETBANKING-1JRW', 99000, 0, 7900, 106900, null,
    now() - interval '48000 minutes', now() - interval '47997 minutes', now() - interval '46797 minutes', now() - interval '45237 minutes', now() - interval '41637 minutes', null, null
  from shoppers s where s.email = 'bharat.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('raw-mango-pickle', '300 g', 'Raw Mango Pickle', 32000, 1, 1, 'Box of 3 jars', 99000, 'Happy anniversary!'),
    ('lime-ginger-pickle', '300 g', 'Lime & Ginger Pickle', 29000, 1, 1, null, null, null),
    ('tamarind-date-chutney', '250 g', 'Tamarind & Date Chutney', 26000, 1, 1, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0011', s.id, s.email, '5000000003', 'Bharat Demo', '88 Pretend Street', '', 'New Delhi', 'Delhi', '110001',
    'shipped', 'upi', 'SIM-UPI-1PVV', 189000, 0, 0, 189000, null,
    now() - interval '7380 minutes', now() - interval '7377 minutes', now() - interval '6177 minutes', now() - interval '4617 minutes', null, null, null
  from shoppers s where s.email = 'bharat.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garlic-pickle', '300 g', 'Garlic Pickle', 33000, 3, null, null, null, null),
    ('ground-turmeric', '1 kg', 'Ground Turmeric', 90000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0012', s.id, s.email, '5000000003', 'Bharat Demo', '3 Make-Believe Marg', 'Sector 9', 'Gurugram', 'Haryana', '122001',
    'payment_failed', 'card', 'SIM-CARD-1VZU', 200000, 0, 0, 200000, null,
    now() - interval '6120 minutes', null, null, null, null, null, now() - interval '6119 minutes'
  from shoppers s where s.email = 'bharat.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garam-masala', '500 g', 'Garam Masala', 100000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0013', s.id, s.email, '5000000004', 'Chitra Demo', '5 Sample Colony', '', 'Chennai', 'Tamil Nadu', '600001',
    'delivered', 'upi', 'SIM-UPI-223T', 90000, 0, 7900, 97900, null,
    now() - interval '43320 minutes', now() - interval '43317 minutes', now() - interval '42117 minutes', now() - interval '40557 minutes', now() - interval '36957 minutes', null, null
  from shoppers s where s.email = 'chitra.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('tamarind-date-chutney', '500 g', 'Tamarind & Date Chutney', 43000, 1, null, null, null, null),
    ('banana-chips', '180 g', 'Banana Chips', 16000, 2, null, null, null, null),
    ('masala-peanuts', '200 g', 'Masala Peanuts', 15000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0014', s.id, s.email, '5000000004', 'Chitra Demo', '5 Sample Colony', '', 'Chennai', 'Tamil Nadu', '600001',
    'cancelled', 'upi', 'SIM-UPI-287S', 46000, 0, 7900, 53900, null,
    now() - interval '24720 minutes', now() - interval '24717 minutes', null, null, null, now() - interval '24417 minutes', null
  from shoppers s where s.email = 'chitra.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('lime-ginger-pickle', '500 g', 'Lime & Ginger Pickle', 46000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0015', s.id, s.email, '5000000004', 'Chitra Demo', '5 Sample Colony', '', 'Chennai', 'Tamil Nadu', '600001',
    'packed', 'card', 'SIM-CARD-2EBR', 173000, 15000, 0, 158000, 'FLAT150',
    now() - interval '3300 minutes', now() - interval '3297 minutes', now() - interval '2097 minutes', null, null, null, null
  from shoppers s where s.email = 'chitra.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('stuffed-red-chilli-pickle', '500 g', 'Stuffed Red Chilli Pickle', 54000, 2, null, null, null, null),
    ('garlic-pickle', '300 g', 'Garlic Pickle', 33000, 1, null, null, null, null),
    ('ground-turmeric', '300 g', 'Ground Turmeric', 32000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0016', s.id, s.email, '5000000005', 'Dev Demo', '42 Placeholder Path', 'Opposite Test Garden', 'Jaipur', 'Rajasthan', '302001',
    'delivered', 'cod', 'SIM-COD-2KFQ', 85000, 0, 7900, 92900, null,
    now() - interval '52200 minutes', now() - interval '52197 minutes', now() - interval '50997 minutes', now() - interval '49437 minutes', now() - interval '45837 minutes', null, null
  from shoppers s where s.email = 'dev.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('masala-peanuts', '400 g', 'Masala Peanuts', 28000, 2, null, null, null, null),
    ('banana-chips', '360 g', 'Banana Chips', 29000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0017', s.id, s.email, '5000000005', 'Dev Demo', '42 Placeholder Path', 'Opposite Test Garden', 'Jaipur', 'Rajasthan', '302001',
    'pending_payment', 'netbanking', null, 90000, 0, 7900, 97900, null,
    now() - interval '60 minutes', null, null, null, null, null, null
  from shoppers s where s.email = 'dev.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garam-masala', '200 g', 'Garam Masala', 44000, 1, null, null, null, null),
    ('sweet-mango-chutney', '500 g', 'Sweet Mango Chutney', 46000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0018', s.id, s.email, '5000000005', 'Dev Demo', '42 Placeholder Path', 'Opposite Test Garden', 'Jaipur', 'Rajasthan', '302001',
    'shipped', 'cod', 'SIM-COD-2WNO', 76000, 0, 7900, 83900, null,
    now() - interval '10380 minutes', now() - interval '10377 minutes', now() - interval '9177 minutes', now() - interval '7617 minutes', null, null, null
  from shoppers s where s.email = 'dev.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('raw-mango-pickle', '500 g', 'Raw Mango Pickle', 50000, 1, null, null, null, null),
    ('tamarind-date-chutney', '250 g', 'Tamarind & Date Chutney', 26000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0019', s.id, s.email, '5000000006', 'Esha Demo', '16 Unreal Enclave', 'Block C', 'Kolkata', 'West Bengal', '700001',
    'delivered', 'card', 'SIM-CARD-32RN', 94000, 9400, 7900, 92500, 'WELCOME10',
    now() - interval '40500 minutes', now() - interval '40497 minutes', now() - interval '39297 minutes', now() - interval '37737 minutes', now() - interval '34137 minutes', null, null
  from shoppers s where s.email = 'esha.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('raw-mango-pickle', '300 g', 'Raw Mango Pickle', 32000, 1, null, null, null, null),
    ('lime-ginger-pickle', '300 g', 'Lime & Ginger Pickle', 29000, 1, null, null, null, null),
    ('garlic-pickle', '300 g', 'Garlic Pickle', 33000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0020', s.id, s.email, '5000000006', 'Esha Demo', '9 Notional Nagar', '', 'Hyderabad', 'Telangana', '500001',
    'placed', 'upi', 'SIM-UPI-38VM', 62000, 0, 7900, 69900, null,
    now() - interval '300 minutes', now() - interval '297 minutes', null, null, null, null, null
  from shoppers s where s.email = 'esha.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('banana-chips', '180 g', 'Banana Chips', 16000, 2, null, null, null, null),
    ('masala-peanuts', '200 g', 'Masala Peanuts', 15000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0021', s.id, s.email, '5000000006', 'Esha Demo', '9 Notional Nagar', '', 'Hyderabad', 'Telangana', '500001',
    'payment_failed', 'netbanking', 'SIM-NETBANKING-3EZL', 68000, 0, 7900, 75900, null,
    now() - interval '13080 minutes', null, null, null, null, null, now() - interval '13079 minutes'
  from shoppers s where s.email = 'esha.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('stuffed-red-chilli-pickle', '300 g', 'Stuffed Red Chilli Pickle', 34000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0022', s.id, s.email, '5000000007', 'Farhan Demo', '27 Test Bazaar Road', '', 'Lucknow', 'Uttar Pradesh', '226001',
    'delivered', 'upi', 'SIM-UPI-3L3K', 151000, 0, 0, 151000, null,
    now() - interval '29220 minutes', now() - interval '29217 minutes', now() - interval '28017 minutes', now() - interval '26457 minutes', now() - interval '22857 minutes', null, null
  from shoppers s where s.email = 'farhan.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('masala-peanuts', '200 g', 'Masala Peanuts', 15000, 1, null, null, null, null),
    ('stuffed-red-chilli-pickle', '300 g', 'Stuffed Red Chilli Pickle', 34000, 1, 1, 'Box of 4 jars', 136000, 'For Eid, with love.'),
    ('garlic-pickle', '300 g', 'Garlic Pickle', 33000, 1, 1, null, null, null),
    ('sweet-mango-chutney', '250 g', 'Sweet Mango Chutney', 28000, 1, 1, null, null, null),
    ('tamarind-date-chutney', '250 g', 'Tamarind & Date Chutney', 26000, 1, 1, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0023', s.id, s.email, '5000000007', 'Farhan Demo', '27 Test Bazaar Road', '', 'Lucknow', 'Uttar Pradesh', '226001',
    'cancelled', 'cod', 'SIM-COD-3R7J', 36000, 0, 7900, 43900, null,
    now() - interval '20220 minutes', now() - interval '20217 minutes', null, null, null, now() - interval '19917 minutes', null
  from shoppers s where s.email = 'farhan.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('ground-turmeric', '150 g', 'Ground Turmeric', 18000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0024', s.id, s.email, '5000000008', 'Gauri Demo', '61 Dummy Gardens', '', 'Ahmedabad', 'Gujarat', '380001',
    'delivered', 'netbanking', 'SIM-NETBANKING-3XBI', 190000, 0, 0, 190000, null,
    now() - interval '57840 minutes', now() - interval '57837 minutes', now() - interval '56637 minutes', now() - interval '55077 minutes', now() - interval '51477 minutes', null, null
  from shoppers s where s.email = 'gauri.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garam-masala', '500 g', 'Garam Masala', 100000, 1, null, null, null, null),
    ('ground-turmeric', '1 kg', 'Ground Turmeric', 90000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0025', s.id, s.email, '5000000008', 'Gauri Demo', '61 Dummy Gardens', '', 'Ahmedabad', 'Gujarat', '380001',
    'shipped', 'card', 'SIM-CARD-43FH', 142000, 0, 0, 142000, null,
    now() - interval '6240 minutes', now() - interval '6237 minutes', now() - interval '5037 minutes', now() - interval '3477 minutes', null, null, null
  from shoppers s where s.email = 'gauri.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('sweet-mango-chutney', '500 g', 'Sweet Mango Chutney', 46000, 2, null, null, null, null),
    ('raw-mango-pickle', '500 g', 'Raw Mango Pickle', 50000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0026', s.id, s.email, '5000000008', 'Gauri Demo', '61 Dummy Gardens', '', 'Ahmedabad', 'Gujarat', '380001',
    'pending_payment', 'upi', null, 29000, 0, 7900, 36900, null,
    now() - interval '1800 minutes', null, null, null, null, null, null
  from shoppers s where s.email = 'gauri.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('lime-ginger-pickle', '300 g', 'Lime & Ginger Pickle', 29000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0027', s.id, s.email, '5000000009', 'Harsh Demo', '12 Imaginary Chowk', 'Behind Sample Mall', 'Bhopal', 'Madhya Pradesh', '462001',
    'delivered', 'cod', 'SIM-COD-4FNF', 92000, 0, 7900, 99900, null,
    now() - interval '37740 minutes', now() - interval '37737 minutes', now() - interval '36537 minutes', now() - interval '34977 minutes', now() - interval '31377 minutes', null, null
  from shoppers s where s.email = 'harsh.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('masala-peanuts', '200 g', 'Masala Peanuts', 15000, 4, null, null, null, null),
    ('banana-chips', '180 g', 'Banana Chips', 16000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0028', s.id, s.email, '5000000009', 'Harsh Demo', '12 Imaginary Chowk', 'Behind Sample Mall', 'Bhopal', 'Madhya Pradesh', '462001',
    'packed', 'upi', 'SIM-UPI-4LRE', 95000, 0, 7900, 102900, null,
    now() - interval '3060 minutes', now() - interval '3057 minutes', now() - interval '1857 minutes', null, null, null, null
  from shoppers s where s.email = 'harsh.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garlic-pickle', '500 g', 'Garlic Pickle', 52000, 1, null, null, null, null),
    ('tamarind-date-chutney', '500 g', 'Tamarind & Date Chutney', 43000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0029', s.id, s.email, '5000000010', 'Indu Demo', '4 Mock Hill Road', '', 'Thiruvananthapuram', 'Kerala', '695001',
    'delivered', 'card', 'SIM-CARD-4RVD', 126000, 0, 0, 126000, null,
    now() - interval '50520 minutes', now() - interval '50517 minutes', now() - interval '49317 minutes', now() - interval '47757 minutes', now() - interval '44157 minutes', null, null
  from shoppers s where s.email = 'indu.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('raw-mango-pickle', '1 kg', 'Raw Mango Pickle', 92000, 1, null, null, null, null),
    ('stuffed-red-chilli-pickle', '300 g', 'Stuffed Red Chilli Pickle', 34000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0030', s.id, s.email, '5000000010', 'Indu Demo', '30 Example Backwaters', '', 'Kochi', 'Kerala', '682001',
    'delivered', 'upi', 'SIM-UPI-4XZC', 113000, 11300, 0, 101700, 'WELCOME10',
    now() - interval '21960 minutes', now() - interval '21957 minutes', now() - interval '20757 minutes', now() - interval '19197 minutes', now() - interval '15597 minutes', null, null
  from shoppers s where s.email = 'indu.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('sweet-mango-chutney', '250 g', 'Sweet Mango Chutney', 28000, 3, null, null, null, null),
    ('banana-chips', '360 g', 'Banana Chips', 29000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0031', s.id, s.email, '5000000010', 'Indu Demo', '30 Example Backwaters', '', 'Kochi', 'Kerala', '682001',
    'placed', 'cod', 'SIM-COD-543B', 53000, 0, 7900, 60900, null,
    now() - interval '1560 minutes', now() - interval '1557 minutes', null, null, null, null, null
  from shoppers s where s.email = 'indu.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('lime-ginger-pickle', '300 g', 'Lime & Ginger Pickle', 29000, 1, null, null, null, null),
    ('garam-masala', '100 g', 'Garam Masala', 24000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0032', s.id, s.email, '5000000011', 'Jai Demo', '75 Fictive Complex', '', 'Patna', 'Bihar', '800001',
    'delivered', 'netbanking', 'SIM-NETBANKING-5A7A', 116000, 0, 0, 116000, null,
    now() - interval '44820 minutes', now() - interval '44817 minutes', now() - interval '43617 minutes', now() - interval '42057 minutes', now() - interval '38457 minutes', null, null
  from shoppers s where s.email = 'jai.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garam-masala', '200 g', 'Garam Masala', 44000, 2, null, null, null, null),
    ('masala-peanuts', '400 g', 'Masala Peanuts', 28000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0033', s.id, s.email, '5000000011', 'Jai Demo', '75 Fictive Complex', '', 'Patna', 'Bihar', '800001',
    'shipped', 'upi', 'SIM-UPI-5GB9', 90000, 0, 7900, 97900, null,
    now() - interval '11760 minutes', now() - interval '11757 minutes', now() - interval '10557 minutes', now() - interval '8997 minutes', null, null, null
  from shoppers s where s.email = 'jai.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('tamarind-date-chutney', '250 g', 'Tamarind & Date Chutney', 26000, 1, null, null, null, null),
    ('ground-turmeric', '300 g', 'Ground Turmeric', 32000, 2, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0034', s.id, s.email, '5000000011', 'Jai Demo', '75 Fictive Complex', '', 'Patna', 'Bihar', '800001',
    'payment_failed', 'card', 'SIM-CARD-5MF8', 32000, 0, 7900, 39900, null,
    now() - interval '16260 minutes', null, null, null, null, null, now() - interval '16259 minutes'
  from shoppers s where s.email = 'jai.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('raw-mango-pickle', '300 g', 'Raw Mango Pickle', 32000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;

with o as (
  insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
    status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code,
    created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at)
  select 'SM-0035', s.id, s.email, '5000000011', 'Jai Demo', '75 Fictive Complex', '', 'Patna', 'Bihar', '800001',
    'cancelled', 'upi', 'SIM-UPI-5SJ7', 252000, 15000, 0, 237000, 'FLAT150',
    now() - interval '27660 minutes', now() - interval '27657 minutes', null, null, null, now() - interval '27357 minutes', null
  from shoppers s where s.email = 'jai.demo@example.com' and s.seed_role is not null
  on conflict (order_number) do nothing
  returning id
)
insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
select o.id, ps.id, v.product_name, v.label, v.unit_price_paise, v.qty, v.gift_group::integer, v.gift_box_label::text, v.gift_box_price_paise::bigint, v.gift_box_note::text
from o
cross join (values
    ('garam-masala', '500 g', 'Garam Masala', 100000, 2, null, null, null, null),
    ('garlic-pickle', '500 g', 'Garlic Pickle', 52000, 1, null, null, null, null)
) as v (slug, label, product_name, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
join products p on p.slug = v.slug
join product_sizes ps on ps.product_id = p.id and ps.label = v.label;
