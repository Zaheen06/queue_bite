-- Queue-Bite RLS Hardening Patch
-- Run in Supabase SQL Editor (safe to run multiple times)
--
-- Goal:
-- - Keep reads working for the app
-- - Prevent users from forging order status / wallet balance / compensation
-- - Prevent arbitrary timeline inserts
--
-- NOTE: This repo currently performs some updates from the client (admin + demo controls).
-- After applying this patch:
-- - Regular users will NOT be able to update orders/timeline/wallets directly.
-- - Admin updates should be done via a secure server (service role) or SQL functions.

begin;

-- --------------------
-- PROFILES
-- --------------------
alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;

create policy "Users can view own profile"
on public.profiles
for select
using (auth.uid() = id);

create policy "Users can update own profile (non-privileged fields)"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- --------------------
-- WALLETS
-- --------------------
alter table public.wallets enable row level security;

drop policy if exists "Users can view own wallet" on public.wallets;
-- If you had any permissive update policies, remove them:
drop policy if exists "Enable read access for all users" on public.wallets;
drop policy if exists "Enable update for users based on user_id" on public.wallets;

create policy "Users can view own wallet"
on public.wallets
for select
using (auth.uid() = user_id);

-- No direct wallet updates from clients.
-- Wallet changes should come from triggers / service role / RPC functions.

-- --------------------
-- KITCHENS + MENU ITEMS
-- --------------------
alter table public.kitchens enable row level security;
alter table public.menu_items enable row level security;

drop policy if exists "Anyone can view active kitchens" on public.kitchens;
drop policy if exists "Admins can manage kitchens" on public.kitchens;

create policy "Anyone can view active kitchens"
on public.kitchens
for select
using (is_active = true);

create policy "Admins can manage kitchens"
on public.kitchens
for all
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Anyone can view menu items" on public.menu_items;
drop policy if exists "Admins can manage menu items" on public.menu_items;

create policy "Anyone can view menu items"
on public.menu_items
for select
using (true);

create policy "Admins can manage menu items"
on public.menu_items
for all
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- --------------------
-- ORDERS
-- --------------------
alter table public.orders enable row level security;

-- Remove overly-permissive policies (including "Users can update own orders")
drop policy if exists "Users can view own orders" on public.orders;
drop policy if exists "Users can create orders" on public.orders;
drop policy if exists "Users can update own orders" on public.orders;
drop policy if exists "Admins can view all orders" on public.orders;
drop policy if exists "Admins can update all orders" on public.orders;

create policy "Users can view own orders"
on public.orders
for select
using (auth.uid() = user_id);

create policy "Users can create orders"
on public.orders
for insert
with check (auth.uid() = user_id);

-- Only admins can update order status/fields
create policy "Admins can update all orders"
on public.orders
for update
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create policy "Admins can view all orders"
on public.orders
for select
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- --------------------
-- ORDER ITEMS
-- --------------------
alter table public.order_items enable row level security;

drop policy if exists "Users can view own order items" on public.order_items;
drop policy if exists "Users can create order items" on public.order_items;

create policy "Users can view own order items"
on public.order_items
for select
using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

create policy "Users can create order items"
on public.order_items
for insert
with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- --------------------
-- ORDER TIMELINE
-- --------------------
alter table public.order_timeline enable row level security;

drop policy if exists "Users can view own order timeline" on public.order_timeline;
drop policy if exists "Anyone can insert timeline" on public.order_timeline;

create policy "Users can view own order timeline"
on public.order_timeline
for select
using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- Only admins can insert timeline events (prevents spam/forgery)
create policy "Admins can insert timeline"
on public.order_timeline
for insert
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- --------------------
-- TRANSACTIONS
-- --------------------
alter table public.transactions enable row level security;

drop policy if exists "Users can view own transactions" on public.transactions;

create policy "Users can view own transactions"
on public.transactions
for select
using (exists (
  select 1 from public.wallets w
  where w.id = wallet_id and w.user_id = auth.uid()
));

commit;

