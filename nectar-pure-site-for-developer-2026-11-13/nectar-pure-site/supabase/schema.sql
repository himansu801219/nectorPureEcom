-- Nectar Pure orders table. Run once in Supabase → SQL Editor.
-- Row Level Security is ON with no policies, so the public anon key can read
-- or write nothing. Only the server (service_role key) touches this table.

create table if not exists public.orders (
  id                  text primary key check (id ~ '^NP-[2-9A-HJ-NP-Z]{6}$'),
  created_at          timestamptz not null default now(),
  customer_name       text not null check (char_length(customer_name) between 2 and 80),
  phone               text not null check (phone ~ '^[6-9][0-9]{9}$'),
  email               text check (email is null or char_length(email) <= 120),
  address             jsonb not null,
  pouches             integer not null check (pouches > 0),
  items               jsonb not null,
  subtotal            integer not null check (subtotal >= 0),
  delivery_fee        integer not null check (delivery_fee >= 0),
  total               integer not null check (total > 0),
  payment_status      text not null check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  razorpay_order_id   text unique,
  razorpay_payment_id text,
  fulfilment_status   text not null default 'new' check (fulfilment_status in ('new', 'packed', 'shipped', 'delivered', 'cancelled')),
  tracking_url        text check (tracking_url is null or tracking_url ~ '^https://'),
  shipment_id         text,
  awb                 text,
  courier             text,
  updated_at          timestamptz not null default now()
);

create index if not exists orders_phone_idx on public.orders (phone);
create index if not exists orders_awb_idx on public.orders (awb);
create index if not exists orders_created_idx on public.orders (created_at desc);

create or replace function public.orders_touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists orders_touch_updated_at on public.orders;
create trigger orders_touch_updated_at before update on public.orders
for each row execute function public.orders_touch_updated_at();

alter table public.orders enable row level security;
alter table public.orders force row level security;
revoke all on public.orders from anon, authenticated;

-- Customer accounts. Same rule: RLS on with no policies, so only the server can reach them.
create table if not exists public.customers (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email      text not null unique check (email = lower(email) and char_length(email) <= 120),
  name       text check (name is null or char_length(name) <= 80),
  phone      text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  address    jsonb
);

-- Only hashes are stored here: never a login code, a session token, or the email itself.
create table if not exists public.login_codes (
  email_hash   text primary key,
  code_hash    text not null,
  salt         text not null,
  expires_at   timestamptz not null,
  attempts     integer not null default 0,
  last_sent_at timestamptz not null,
  sent_count   integer not null default 1,
  window_start timestamptz not null
);

create table if not exists public.customer_sessions (
  token_hash  text primary key,
  customer_id uuid not null references public.customers (id) on delete cascade,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now()
);

-- Deleting an account keeps its orders (tax law), just no longer linked to anyone.
alter table public.orders add column if not exists customer_id uuid references public.customers (id) on delete set null;

create index if not exists orders_customer_idx on public.orders (customer_id, created_at desc);
create index if not exists customer_sessions_customer_idx on public.customer_sessions (customer_id);
create index if not exists login_codes_expires_idx on public.login_codes (expires_at);

alter table public.customers enable row level security;
alter table public.customers force row level security;
alter table public.login_codes enable row level security;
alter table public.login_codes force row level security;
alter table public.customer_sessions enable row level security;
alter table public.customer_sessions force row level security;
revoke all on public.customers, public.login_codes, public.customer_sessions from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Admin panel (/admin). Safe to run again on an existing database.
-- Same rule as above: RLS on with no policies, so only the server can reach these.
-- ---------------------------------------------------------------------------

-- A private note on each order, visible only in the admin panel.
alter table public.orders add column if not exists admin_note text check (admin_note is null or char_length(admin_note) <= 2000);
-- Where the order came from: the website, or added by hand for a WhatsApp / phone sale.
alter table public.orders add column if not exists channel text not null default 'website' check (channel in ('website', 'whatsapp'));
create index if not exists orders_status_idx on public.orders (payment_status, fulfilment_status, created_at desc);

-- Admin sign-ins. Only a hash of the session token is stored.
create table if not exists public.admin_sessions (
  token_hash text primary key,
  email      text not null check (email = lower(email) and char_length(email) <= 120),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  ip         text check (ip is null or char_length(ip) <= 64),
  user_agent text check (user_agent is null or char_length(user_agent) <= 300)
);
create index if not exists admin_sessions_email_idx on public.admin_sessions (email);

-- Who did what in the admin panel, and when. Rows are only ever added.
create table if not exists public.admin_audit (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  admin_email text not null check (char_length(admin_email) <= 120),
  action      text not null check (char_length(action) <= 40),
  target      text check (target is null or char_length(target) <= 80),
  details     jsonb
);
create index if not exists admin_audit_at_idx on public.admin_audit (at desc);

-- Messages sent through the website's contact form.
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name       text not null check (char_length(name) between 2 and 80),
  email      text not null check (char_length(email) <= 120),
  phone      text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  message    text not null check (char_length(message) between 1 and 2000),
  status     text not null default 'new' check (status in ('new', 'replied', 'archived'))
);
create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);

alter table public.admin_sessions enable row level security;
alter table public.admin_sessions force row level security;
alter table public.admin_audit enable row level security;
alter table public.admin_audit force row level security;
alter table public.contact_messages enable row level security;
alter table public.contact_messages force row level security;
revoke all on public.admin_sessions, public.admin_audit, public.contact_messages from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Inventory & Stock Management (/admin/inventory)
-- Safe to run again on an existing database.
-- ---------------------------------------------------------------------------

create table if not exists public.inventory (
  id                  text primary key,
  name                text not null,
  sku                 text not null,
  stock               integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 20 check (low_stock_threshold >= 0),
  in_stock            boolean not null default true,
  updated_at          timestamptz not null default now()
);

create table if not exists public.inventory_logs (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  item_id     text not null references public.inventory (id) on delete cascade,
  change      integer not null,
  balance     integer not null check (balance >= 0),
  reason      text not null check (char_length(reason) <= 100),
  reference   text check (reference is null or char_length(reference) <= 80),
  admin_email text check (admin_email is null or char_length(admin_email) <= 120),
  note        text check (note is null or char_length(note) <= 500)
);

create index if not exists inventory_logs_at_idx on public.inventory_logs (at desc);

alter table public.inventory enable row level security;
alter table public.inventory force row level security;
alter table public.inventory_logs enable row level security;
alter table public.inventory_logs force row level security;
revoke all on public.inventory, public.inventory_logs from anon, authenticated;

-- Seed default initial inventory if not present
insert into public.inventory (id, name, sku, stock, low_stock_threshold, in_stock)
values
  ('pouch-250g', 'All-in-1 Masala 250 g Pouch (Master Stock)', 'NP-POUCH-250G', 250, 20, true),
  ('np-aio-250', 'All-in-1 Masala 250 g', 'NP-AIO-250G', 250, 20, true),
  ('np-aio-500', 'All-in-1 Masala 500 g (2 packs)', 'NP-AIO-2X250G', 125, 10, true),
  ('np-aio-1000', 'All-in-1 Masala 1 kg (4 packs)', 'NP-AIO-4X250G', 62, 5, true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Customer Reviews (/api/reviews, /admin/reviews)
-- ---------------------------------------------------------------------------

create table if not exists public.reviews (
  id          text primary key,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 2 and 80),
  city        text not null check (char_length(city) between 2 and 60),
  rating      integer not null check (rating between 1 and 5),
  title       text check (title is null or char_length(title) <= 120),
  text        text not null check (char_length(text) between 5 and 1000),
  order_id    text check (order_id is null or char_length(order_id) <= 20),
  email       text check (email is null or char_length(email) <= 120),
  verified    boolean not null default false,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  photo       text
);

create index if not exists reviews_status_created_idx on public.reviews (status, created_at desc);
create index if not exists reviews_order_idx on public.reviews (order_id);

alter table public.reviews enable row level security;
alter table public.reviews force row level security;
revoke all on public.reviews from anon, authenticated;


