-- Al Taj Al Ramady: branches, menu, orders, and staff roles.
-- Guest checkout is inserted with the service role. Public clients can read the menu only.
-- If the SQL editor says relation "branches" already exists, do not run this file again.
-- Run supabase/migrations/003_seed_al_taj.sql instead. The tables are already in the project.

create extension if not exists pgcrypto;

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_ar text not null,
  city text not null default 'Sharjah',
  address_en text not null,
  address_ar text not null,
  whatsapp_number text not null,
  delivery_zones jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  slug text not null,
  name_en text not null,
  name_ar text not null,
  sort_order integer not null default 0,
  unique (branch_id, slug)
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  name_en text not null,
  name_ar text not null,
  description_en text not null,
  description_ar text not null,
  image_url text,
  base_price_aed numeric(10, 2) not null check (base_price_aed >= 0),
  is_deg_or_catering boolean not null default false,
  serves_pax text,
  is_available boolean not null default true,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  branch_id uuid not null references public.branches (id),
  customer_id uuid references auth.users (id),
  customer_name text not null,
  customer_phone text not null,
  delivery_area text not null,
  delivery_address text not null,
  order_notes text,
  items jsonb not null,
  subtotal_aed numeric(10, 2) not null check (subtotal_aed >= 0),
  delivery_fee_aed numeric(10, 2) not null check (delivery_fee_aed >= 0),
  total_aed numeric(10, 2) not null check (total_aed >= 0),
  payment_method text not null check (payment_method in ('stripe', 'cod')),
  payment_status text not null check (payment_status in ('pending', 'paid', 'failed')),
  order_status text not null check (order_status in ('new', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);

create table public.staff_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  role text not null check (role in ('admin', 'kitchen')),
  primary key (user_id, branch_id)
);

create index orders_branch_created_idx on public.orders (branch_id, created_at desc);
create index orders_phone_idx on public.orders (customer_phone);
create index menu_items_branch_idx on public.menu_items (branch_id, is_available);

alter table public.orders replica identity full;

alter table public.branches enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.staff_roles enable row level security;

create policy "public reads active branches"
  on public.branches for select
  to anon, authenticated
  using (is_active = true);

create policy "public reads categories"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "public reads menu"
  on public.menu_items for select
  to anon, authenticated
  using (true);

create policy "admin updates menu"
  on public.menu_items for update
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = menu_items.branch_id
        and staff.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = menu_items.branch_id
        and staff.role = 'admin'
    )
  );

create policy "staff reads own role"
  on public.staff_roles for select
  to authenticated
  using (user_id = auth.uid());

create policy "staff reads branch orders"
  on public.orders for select
  to authenticated
  using (
    customer_id = auth.uid()
    or exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = orders.branch_id
    )
  );

create policy "staff updates branch orders"
  on public.orders for update
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = orders.branch_id
    )
  )
  with check (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = orders.branch_id
    )
  );

grant select on public.branches, public.categories, public.menu_items to anon, authenticated;
grant select on public.staff_roles to authenticated;
grant select, update on public.orders to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
exception
  when undefined_object then null;
end $$;

insert into public.branches (
  id, name_en, name_ar, city, address_en, address_ar, whatsapp_number, delivery_zones
) values (
  '11111111-1111-4111-8111-111111111111',
  'Al Taj Al Ramady',
  'التاج الرمادي',
  'Sharjah',
  'Royal Building 14/1, 125 Street, Ground Floor, Industrial Area 17, Sharjah',
  'مبنى رويال 14/1، شارع 125، الطابق الأرضي، المنطقة الصناعية 17، الشارقة',
  '971551383049',
  '[
    {"id":"al-majaz","name_en":"Al Majaz","name_ar":"المجاز","fee_aed":8},
    {"id":"al-khan","name_en":"Al Khan","name_ar":"الخان","fee_aed":8},
    {"id":"al-taawun","name_en":"Al Taawun","name_ar":"التعاون","fee_aed":7},
    {"id":"al-qasimia","name_en":"Al Qasimia","name_ar":"القاسمية","fee_aed":7},
    {"id":"rolla","name_en":"Rolla","name_ar":"الرولة","fee_aed":8},
    {"id":"abu-shagara","name_en":"Abu Shagara","name_ar":"أبو شغارة","fee_aed":9},
    {"id":"al-nabba","name_en":"Al Nabba","name_ar":"النباعة","fee_aed":9},
    {"id":"al-nahda","name_en":"Al Nahda","name_ar":"النهضة","fee_aed":10},
    {"id":"muwaileh","name_en":"Muwaileh","name_ar":"المويلح","fee_aed":12},
    {"id":"industrial","name_en":"Industrial Area","name_ar":"المنطقة الصناعية","fee_aed":12},
    {"id":"aljada","name_en":"Aljada","name_ar":"الجادة","fee_aed":14},
    {"id":"university-city","name_en":"University City","name_ar":"المدينة الجامعية","fee_aed":15}
  ]'::jsonb
);

insert into public.categories (id, branch_id, slug, name_en, name_ar, sort_order) values
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-111111111111', 'iftar', 'Ramadan Iftar', 'وجبة الإفطار', 4),
  ('22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-111111111111', 'biryani', 'Chicken & Mutton Biryani', 'برياني دجاج ولحم', 1),
  ('22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-111111111111', 'pulao', 'Chicken & Mutton Pulao', 'بلاو دجاج ولحم', 2),
  ('22222222-2222-4222-8222-000000000004', '11111111-1111-4111-8111-111111111111', 'house', 'Harees & Zarda', 'هريس وزرطة', 3);

insert into public.menu_items (
  id, branch_id, category_id, name_en, name_ar, description_en, description_ar,
  base_price_aed, is_deg_or_catering, serves_pax, is_available, tags
) values
  ('33333333-3333-4333-8333-000000000001', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000002', 'Chicken Biryani', 'برياني دجاج', 'Chicken biryani trays at AED 10, 15, and 20.', 'صواني برياني دجاج بـ ١٠ و١٥ و٢٠ درهماً.', 10, false, '700g–1200g', true, array['bestseller','chicken','biryani']),
  ('33333333-3333-4333-8333-000000000002', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000002', 'Mutton Biryani', 'برياني لحم', 'Mutton biryani trays at AED 10, 15, and 20.', 'صواني برياني لحم بـ ١٠ و١٥ و٢٠ درهماً.', 10, false, '700g–1200g', true, array['bestseller','mutton','biryani']),
  ('33333333-3333-4333-8333-000000000003', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000003', 'Chicken Pulao', 'بلاو دجاج', 'Chicken pulao trays at AED 10, 15, and 20.', 'صواني بلاو دجاج بـ ١٠ و١٥ و٢٠ درهماً.', 10, false, '700g–1200g', true, array['chicken','pulao']),
  ('33333333-3333-4333-8333-000000000004', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000003', 'Mutton Pulao', 'بلاو لحم', 'Mutton pulao trays at AED 10, 15, and 20.', 'صواني بلاو لحم بـ ١٠ و١٥ و٢٠ درهماً.', 10, false, '700g–1200g', true, array['mutton','pulao']),
  ('33333333-3333-4333-8333-000000000005', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000004', 'Harees', 'هريس', 'Harees at AED 5, 10, and 15.', 'هريس بـ ٥ و١٠ و١٥ درهماً.', 5, false, 'AED 5 / 10 / 15', true, array['bestseller','harees','house']),
  ('33333333-3333-4333-8333-000000000006', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000004', 'Zarda', 'زرطة', 'Sweet zarda at AED 5 and 10.', 'زرطة حلوة بـ ٥ و١٠ دراهم.', 5, false, 'AED 5 / 10', true, array['sweet','house']),
  ('33333333-3333-4333-8333-000000000007', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001', 'Iftar · Mutton Biryani', 'إفطار · برياني لحم', 'Ramadan iftar meal with one laban and two dates.', 'وجبة إفطار مع لبن وتمرين.', 5.5, false, '1 laban, 2 dates', true, array['iftar','mutton','biryani']),
  ('33333333-3333-4333-8333-000000000008', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001', 'Iftar · Mutton Pulao', 'إفطار · بلاو لحم', 'Ramadan iftar meal with one laban and two dates.', 'وجبة إفطار مع لبن وتمرين.', 5.5, false, '1 laban, 2 dates', true, array['iftar','mutton','pulao']),
  ('33333333-3333-4333-8333-000000000009', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001', 'Iftar · Chicken Biryani', 'إفطار · برياني دجاج', 'Ramadan iftar meal with one laban and two dates.', 'وجبة إفطار مع لبن وتمرين.', 5.5, false, '1 laban, 2 dates', true, array['iftar','chicken','biryani']),
  ('33333333-3333-4333-8333-000000000010', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001', 'Iftar · Chicken Pulao', 'إفطار · بلاو دجاج', 'Ramadan iftar meal with one laban and two dates.', 'وجبة إفطار مع لبن وتمرين.', 5.5, false, '1 laban, 2 dates', true, array['iftar','chicken','pulao']);
