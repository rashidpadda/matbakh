-- Admin CRUD: offers, menu insert/delete, branch settings, and the menu-images bucket.
-- Apply in the Supabase SQL editor after 001_init.sql.

alter table public.menu_items add column if not exists slug text;
alter table public.menu_items add column if not exists serves_pax_ar text;

create table if not exists public.offers (
  id text primary key,
  branch_id uuid not null references public.branches (id) on delete cascade,
  title_en text not null,
  title_ar text not null,
  subtitle_en text not null default '',
  subtitle_ar text not null default '',
  badge_en text not null default '',
  badge_ar text not null default '',
  original_price_aed numeric(10, 2),
  offer_price_aed numeric(10, 2),
  image_url text,
  cta_type text not null default 'whatsapp' check (cta_type in ('cart', 'whatsapp')),
  menu_item_id uuid references public.menu_items (id) on delete set null,
  whatsapp_text_en text not null default '',
  whatsapp_text_ar text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- An earlier template created offers.id as uuid and omitted the WhatsApp columns.
do $$
declare
  id_type text;
begin
  select data_type into id_type
  from information_schema.columns
  where table_schema = 'public' and table_name = 'offers' and column_name = 'id';

  if id_type = 'uuid' then
    begin
      alter table public.offers alter column id drop default;
    exception
      when others then null;
    end;
    alter table public.offers alter column id type text using id::text;
  end if;
end $$;

alter table public.offers add column if not exists menu_item_id uuid references public.menu_items (id) on delete set null;
alter table public.offers add column if not exists whatsapp_text_en text not null default '';
alter table public.offers add column if not exists whatsapp_text_ar text not null default '';

alter table public.offers enable row level security;

grant insert, update, delete on public.menu_items to authenticated;
grant insert, update, delete on public.categories to authenticated;
grant update on public.branches to authenticated;
grant select on public.offers to anon, authenticated;
grant insert, update, delete on public.offers to authenticated;

drop policy if exists "admin inserts menu" on public.menu_items;
create policy "admin inserts menu"
  on public.menu_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = menu_items.branch_id
        and staff.role = 'admin'
    )
  );

drop policy if exists "admin deletes menu" on public.menu_items;
create policy "admin deletes menu"
  on public.menu_items for delete
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = menu_items.branch_id
        and staff.role = 'admin'
    )
  );

drop policy if exists "admin writes categories" on public.categories;
create policy "admin writes categories"
  on public.categories for all
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = categories.branch_id
        and staff.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = categories.branch_id
        and staff.role = 'admin'
    )
  );

drop policy if exists "admin updates branch" on public.branches;
create policy "admin updates branch"
  on public.branches for update
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = branches.id
        and staff.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = branches.id
        and staff.role = 'admin'
    )
  );

drop policy if exists "public reads active offers" on public.offers;
create policy "public reads active offers"
  on public.offers for select
  to anon, authenticated
  using (true);

drop policy if exists "admin reads offers" on public.offers;
create policy "admin reads offers"
  on public.offers for select
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = offers.branch_id
        and staff.role = 'admin'
    )
  );

drop policy if exists "admin writes offers" on public.offers;
create policy "admin writes offers"
  on public.offers for all
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = offers.branch_id
        and staff.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = offers.branch_id
        and staff.role = 'admin'
    )
  );

insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do update set public = true;

drop policy if exists "public reads menu images" on storage.objects;
create policy "public reads menu images"
  on storage.objects for select
  to public
  using (bucket_id = 'menu-images');

drop policy if exists "admin uploads menu images" on storage.objects;
create policy "admin uploads menu images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'menu-images'
    and exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.role = 'admin'
    )
  );

drop policy if exists "admin updates menu images" on storage.objects;
create policy "admin updates menu images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'menu-images'
    and exists (
      select 1 from public.staff_roles staff
        where staff.user_id = auth.uid()
          and staff.role = 'admin'
    )
  );

insert into public.offers (
  id, branch_id, title_en, title_ar, subtitle_en, subtitle_ar, badge_en, badge_ar,
  original_price_aed, offer_price_aed, cta_type, whatsapp_text_en, whatsapp_text_ar, is_active, sort_order
) values
  (
    'iftar-box', '11111111-1111-4111-8111-111111111111',
    'Iftar box', 'صندوق الإفطار',
    'Chicken or mutton biryani, or chicken or mutton pulao, with one laban and two dates. AED 5.5 a box on the Ramadan board.',
    'برياني دجاج أو لحم، أو بلاو دجاج أو لحم، مع لبن وتمرين. ٥٫٥ درهم للصندوق على لوحة رمضان.',
    'AED 5.5', '٥٫٥ د.إ', null, 5.5, 'whatsapp',
    'Hello Al Taj Al Ramady, I want Ramadan iftar boxes in Sharjah.',
    'السلام عليكم التاج الرمادي، أبغى صناديق إفطار رمضان في الشارقة.',
    true, 0
  ),
  (
    'family-trays', '11111111-1111-4111-8111-111111111111',
    'Family tray feast', 'سفرة صواني العائلة',
    '1200g biryani or pulao is AED 20. Add harees or zarda and the kitchen confirms how many trays to send.',
    '١٢٠٠ غ برياني أو بلاو بـ ٢٠ درهماً. يمكن إضافة هريس أو زرطة والمطبخ يؤكد عدد الصواني.',
    'From AED 20', 'من ٢٠ د.إ', null, 20, 'whatsapp',
    'Hello Al Taj Al Ramady, I want a family tray order in Sharjah.',
    'السلام عليكم التاج الرمادي، أبغى طلب صواني للعائلة في الشارقة.',
    true, 1
  ),
  (
    'suhoor-pulao', '11111111-1111-4111-8111-111111111111',
    'Suhoor pulao', 'بلاو السحور',
    'Chicken or mutton pulao at AED 10, 15, or 20 for 700g, 900g, and 1200g.',
    'بلاو دجاج أو لحم بـ ١٠ أو ١٥ أو ٢٠ درهماً لمقاس ٧٠٠ و٩٠٠ و١٢٠٠ غ.',
    'AED 10 – 20', '١٠ – ٢٠ د.إ', null, 10, 'whatsapp',
    'Hello Al Taj Al Ramady, I want pulao for suhoor in Sharjah.',
    'السلام عليكم التاج الرمادي، أبغى بلاو للسحور في الشارقة.',
    true, 2
  )
on conflict (id) do nothing;

drop policy if exists "admin deletes menu images" on storage.objects;
create policy "admin deletes menu images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'menu-images'
    and exists (
      select 1 from public.staff_roles staff
        where staff.user_id = auth.uid()
          and staff.role = 'admin'
    )
  );
