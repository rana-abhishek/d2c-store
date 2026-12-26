-- Store schema. Money is integer paise (GST-inclusive). Emails are stored lower-cased (no citext: the app login cannot create extensions).
-- Every table here ends with row level security on, no policies, no grants (see the loop at the bottom).

create table categories (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  hindi_name text not null default '',
  sort integer not null default 0,
  status text not null default 'visible' check (status in ('visible', 'hidden', 'archived'))
);

create table products (
  id bigint generated always as identity primary key,
  slug text not null unique,
  category_id bigint not null references categories (id) on delete restrict,
  name text not null,
  short_line text not null default '',
  description text not null default '',
  ingredients text not null default '',
  allergens text not null default '',
  shelf_life text not null default '',
  storage text not null default '',
  spice_level smallint not null default 0 check (spice_level between 0 and 3),
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden', 'archived')),
  pack_art text not null default '',
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on products (category_id);
create index products_status_idx on products (status);

create table product_sizes (
  id bigint generated always as identity primary key,
  product_id bigint not null references products (id) on delete restrict,
  label text not null,
  grams integer not null check (grams > 0),
  price_paise bigint not null check (price_paise >= 0),
  stock integer not null default 0 check (stock >= 0),
  sort integer not null default 0,
  active boolean not null default true,
  unique (product_id, label)
);

create table shoppers (
  id bigint generated always as identity primary key,
  email text not null check (email = lower(email)),
  name text not null,
  phone text not null default '',
  password_hash text not null,
  created_at timestamptz not null default now()
);
create unique index shoppers_email_key on shoppers (lower(email));

create table shopper_sessions (
  id bigint generated always as identity primary key,
  shopper_id bigint not null references shoppers (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index shopper_sessions_shopper_idx on shopper_sessions (shopper_id);
create index shopper_sessions_expires_idx on shopper_sessions (expires_at);

create table addresses (
  id bigint generated always as identity primary key,
  shopper_id bigint not null references shoppers (id) on delete cascade,
  recipient text not null,
  phone text not null,
  line1 text not null,
  line2 text not null default '',
  city text not null,
  state text not null,
  pin text not null check (pin ~ '^[0-9]{6}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index addresses_shopper_idx on addresses (shopper_id);

-- A gift box is one cart line holding chosen jars. box_key points at a box size in settings (price comes from there).
create table gift_boxes (
  id bigint generated always as identity primary key,
  shopper_id bigint not null references shoppers (id) on delete cascade,
  box_key text not null,
  created_at timestamptz not null default now()
);
create index gift_boxes_shopper_idx on gift_boxes (shopper_id);

create table gift_box_items (
  gift_box_id bigint not null references gift_boxes (id) on delete cascade,
  size_id bigint not null references product_sizes (id) on delete restrict,
  qty integer not null check (qty > 0),
  primary key (gift_box_id, size_id)
);
create index gift_box_items_size_idx on gift_box_items (size_id);

-- A cart line is either one product size or one gift box, never both.
create table cart_lines (
  id bigint generated always as identity primary key,
  shopper_id bigint not null references shoppers (id) on delete cascade,
  size_id bigint references product_sizes (id) on delete cascade,
  gift_box_id bigint references gift_boxes (id) on delete cascade,
  qty integer not null check (qty > 0),
  created_at timestamptz not null default now(),
  check ((size_id is null) <> (gift_box_id is null))
);
create index cart_lines_shopper_idx on cart_lines (shopper_id);
create unique index cart_lines_shopper_size_key on cart_lines (shopper_id, size_id) where size_id is not null;
create unique index cart_lines_gift_box_key on cart_lines (gift_box_id) where gift_box_id is not null;

create table discount_codes (
  id bigint generated always as identity primary key,
  code text not null unique check (code = upper(code)),
  kind text not null check (kind in ('percent', 'flat')),
  value bigint not null check (value > 0 and (kind <> 'percent' or value <= 100)),
  min_subtotal_paise bigint not null default 0 check (min_subtotal_paise >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0)
);

create table orders (
  id bigint generated always as identity primary key,
  order_number text not null unique,
  shopper_id bigint references shoppers (id) on delete set null,
  email text not null,
  phone text not null,
  ship_recipient text not null,
  ship_line1 text not null,
  ship_line2 text not null default '',
  ship_city text not null,
  ship_state text not null,
  ship_pin text not null,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'placed', 'packed', 'shipped', 'delivered', 'cancelled', 'payment_failed')),
  payment_method text not null check (payment_method in ('upi', 'card', 'netbanking', 'cod')),
  subtotal_paise bigint not null check (subtotal_paise >= 0),
  discount_paise bigint not null default 0 check (discount_paise >= 0),
  delivery_paise bigint not null default 0 check (delivery_paise >= 0),
  total_paise bigint not null check (total_paise >= 0),
  discount_code text,
  created_at timestamptz not null default now(),
  placed_at timestamptz,
  packed_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  payment_failed_at timestamptz
);
create index orders_shopper_idx on orders (shopper_id, created_at desc);
create index orders_status_idx on orders (status, created_at desc);

-- Snapshots keep past orders readable after a product changes. Products are archived, never deleted.
-- Items in a gift box share gift_group (1, 2, ... within the order); gift_box_label and gift_box_price_paise are set on one row per group.
create table order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references orders (id) on delete cascade,
  size_id bigint not null references product_sizes (id) on delete restrict,
  product_name text not null,
  size_label text not null,
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  qty integer not null check (qty > 0),
  gift_group integer,
  gift_box_label text,
  gift_box_price_paise bigint check (gift_box_price_paise is null or gift_box_price_paise >= 0)
);
create index order_items_order_idx on order_items (order_id);
create index order_items_size_idx on order_items (size_id);

create table admins (
  id bigint generated always as identity primary key,
  email text not null check (email = lower(email)),
  name text not null,
  role text not null check (role in ('owner', 'admin')),
  password_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index admins_email_key on admins (lower(email));

create table admin_sessions (
  id bigint generated always as identity primary key,
  admin_id bigint not null references admins (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index admin_sessions_admin_idx on admin_sessions (admin_id);
create index admin_sessions_expires_idx on admin_sessions (expires_at);

create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

create table settings (
  key text primary key,
  value jsonb not null
);

do $$
declare t text;
begin
  foreach t in array array[
    'categories', 'products', 'product_sizes', 'shoppers', 'shopper_sessions', 'addresses',
    'gift_boxes', 'gift_box_items', 'cart_lines', 'discount_codes', 'orders', 'order_items',
    'admins', 'admin_sessions', 'rate_limits', 'settings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke all on table public.%I from anon', t);
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute format('revoke all on table public.%I from authenticated', t);
    end if;
  end loop;
end $$;
