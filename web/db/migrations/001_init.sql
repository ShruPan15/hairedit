-- Hair Edit schema. Money is stored in paise (integer). Times are timestamptz; the business
-- runs on India Standard Time (Asia/Kolkata, UTC+05:30, no daylight saving).

create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- ───────── Settings (editable in Admin) ─────────
create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into settings (key, value) values
  ('deposit_threshold_paise', 'null'),   -- deposit only for prices strictly above this; null = not set yet
  ('deposit_percent', '25'),
  ('cancel_window_hours', '24'),
  ('hold_minutes', '10'),
  ('member_discount_percent', '10'),
  ('recent_visit_discount_percent', '15'),
  ('recent_visit_days', '30'),
  ('shipping_fee_paise', 'null'),
  ('delivery_time_text', 'null'),
  ('return_window_days', 'null'),
  ('whatsapp_number', 'null'),
  ('contact_email', 'null'),
  ('social_links', '[]'),
  ('slot_step_minutes', '15');

-- ───────── People ─────────
create table users (
  id uuid primary key default gen_random_uuid(),
  name text,
  phone text unique,               -- E.164, e.g. +919876543210
  email text unique,
  role text not null default 'client' check (role in ('client', 'staff', 'owner')),
  password_hash text,              -- staff/owner only
  salon_id uuid,                   -- staff: the one salon they manage
  marketing_consent boolean not null default false,
  created_at timestamptz not null default now(),
  check (phone is not null or email is not null)
);

create table otp_codes (
  id uuid primary key default gen_random_uuid(),
  target text not null,            -- phone or email
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index on otp_codes (target, created_at desc);

create table sessions (
  id text primary key,             -- sha256 of the random cookie token
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ───────── Salons ─────────
create table salons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  address text,
  map_url text,          -- directions link
  map_embed_url text,    -- Google Maps embed src
  phone text,
  active boolean not null default true,
  sort int not null default 0
);
alter table users add constraint users_salon_fk foreign key (salon_id) references salons(id) on delete set null;

create table salon_hours (
  salon_id uuid not null references salons(id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),   -- 0 = Sunday
  opens time not null,
  closes time not null check (closes > opens),
  primary key (salon_id, weekday)
);

create table salon_closures (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  day date not null,
  reason text,
  unique (salon_id, day)
);

-- ───────── Artists & services ─────────
create table levels (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  rank int not null default 0
);

create table artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  level_id uuid not null references levels(id),
  active boolean not null default true
);

-- Which days and hours an artist works at which salon.
create table artist_schedules (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists(id) on delete cascade,
  salon_id uuid not null references salons(id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  starts time not null,
  ends time not null check (ends > starts),
  unique (artist_id, weekday)   -- one salon per artist per weekday
);

create table service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort int not null default 0
);

create table services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid not null references service_categories(id),
  name text not null,
  description text,
  requires_strand_test boolean not null default false,  -- e.g. ammonia-free straightening
  is_consultation boolean not null default false,       -- the free consultation + strand test
  active boolean not null default true,
  sort int not null default 0
);

create table service_prices (
  service_id uuid not null references services(id) on delete cascade,
  level_id uuid not null references levels(id) on delete cascade,
  price_paise int not null check (price_paise >= 0),
  duration_min int not null check (duration_min > 0),
  primary key (service_id, level_id)
);

create table artist_services (
  artist_id uuid not null references artists(id) on delete cascade,
  service_id uuid not null references services(id) on delete cascade,
  primary key (artist_id, service_id)
);

-- ───────── Bookings ─────────
create sequence booking_code_seq start 1001;

create table bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('HE' || nextval('booking_code_seq')),
  client_id uuid references users(id),
  client_name text not null,
  client_phone text,
  salon_id uuid not null references salons(id),
  artist_id uuid not null references artists(id),
  service_id uuid not null references services(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  price_paise int not null,
  duration_min int not null,
  deposit_paise int not null default 0,
  status text not null check (status in ('held', 'confirmed', 'completed', 'cancelled', 'no_show', 'expired')),
  hold_expires_at timestamptz,
  source text not null default 'web' check (source in ('web', 'walk_in', 'phone')),
  policy_accepted_at timestamptz,
  deposit_refunded boolean not null default false,
  cancelled_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- THE double-booking guarantee: one artist can never hold two overlapping live bookings,
  -- whichever salon they are in. Enforced by Postgres, so it holds under concurrent requests.
  constraint no_artist_overlap exclude using gist (
    artist_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('held', 'confirmed', 'completed', 'no_show'))
);
create index on bookings (salon_id, starts_at);
create index on bookings (client_id, starts_at);

-- Consultation + strand test results, recorded by staff. Unlocks strand-test services.
create table consultations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references users(id) on delete cascade,
  salon_id uuid references salons(id),
  booking_id uuid references bookings(id),
  consultation_completed boolean not null,
  strand_test text not null check (strand_test in ('pass', 'fail', 'not_done')),
  notes text,
  recorded_by uuid references users(id),
  recorded_at timestamptz not null default now()
);
create index on consultations (client_id);

-- ───────── Shop ─────────
create table products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  brand text not null,
  name text not null,
  size text,
  category text not null,
  concerns text[] not null default '{}',
  description text,
  price_paise int not null check (price_paise >= 0),
  stock int not null default 0 check (stock >= 0),
  image_path text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create sequence order_code_seq start 5001;

create table orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('HO' || nextval('order_code_seq')),
  user_id uuid references users(id),
  name text not null,
  phone text not null,
  email text,
  fulfilment text not null check (fulfilment in ('ship', 'pickup')),
  pickup_salon_id uuid references salons(id),
  address jsonb,
  subtotal_paise int not null,
  discount_percent int not null default 0,
  discount_paise int not null default 0,
  shipping_paise int not null default 0,
  total_paise int not null,
  status text not null check (status in ('pending_payment', 'paid', 'packed', 'shipped', 'ready_for_pickup', 'completed', 'cancelled', 'expired')),
  stock_reserved_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fulfilment = 'ship' and address is not null or fulfilment = 'pickup' and pickup_salon_id is not null)
);

create table order_items (
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  name text not null,
  unit_price_paise int not null,
  qty int not null check (qty > 0),
  primary key (order_id, product_id)
);

-- ───────── Payments ─────────
create table payments (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('booking', 'order')),
  ref_id uuid not null,
  provider text not null,
  provider_order_id text not null unique,
  provider_payment_id text unique,
  amount_paise int not null,
  status text not null check (status in ('created', 'paid', 'failed', 'refunded', 'refund_failed')),
  refund_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on payments (kind, ref_id);

-- ───────── Content ─────────
create table offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  link text,
  ends_on date not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table gallery_photos (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  alt text not null,
  caption text,
  service_id uuid references services(id) on delete set null,
  salon_id uuid references salons(id) on delete set null,
  client_consent boolean not null default false,
  consent_recorded_by uuid references users(id),
  consent_recorded_at timestamptz,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  -- A photo can never be published without consent.
  check (not published or client_consent)
);

-- The only way public pages read the gallery.
create view public_gallery as
  select id, image_path, alt, caption, service_id, salon_id, created_at
  from gallery_photos
  where client_consent and published;

create table contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  message text not null,
  ip_hash text,
  created_at timestamptz not null default now()
);

create table rate_limits (
  bucket text not null,
  hit_at timestamptz not null default now()
);
create index on rate_limits (bucket, hit_at);

-- Withdrawing consent unpublishes the photo in the same statement, so it disappears at once.
create function gallery_consent_guard() returns trigger language plpgsql as $$
begin
  if not new.client_consent then new.published := false; end if;
  return new;
end $$;
create trigger gallery_consent_guard before insert or update on gallery_photos
  for each row execute function gallery_consent_guard();
