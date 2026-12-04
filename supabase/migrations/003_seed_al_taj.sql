-- Paste this whole file into the Supabase SQL editor and press Run.
-- Do not run 001_init.sql again. Those tables already exist, which is why it
-- stopped with: relation "branches" already exists.
--
-- This adds Al Taj Al Ramady (branch 11111111-1111-4111-8111-111111111111),
-- the printed board, the three Ramadan offers, and the admin policies.
-- It does not delete the placeholder restaurant already in the project.
-- That placeholder is marked inactive so the live site does not treat it as this kitchen.

alter table public.menu_items add column if not exists slug text;
alter table public.menu_items add column if not exists serves_pax_ar text;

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

insert into public.branches (
  id, name_en, name_ar, city, address_en, address_ar, whatsapp_number, delivery_zones, is_active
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
  ]'::jsonb,
  true
)
on conflict (id) do update set
  name_en = excluded.name_en,
  name_ar = excluded.name_ar,
  city = excluded.city,
  address_en = excluded.address_en,
  address_ar = excluded.address_ar,
  whatsapp_number = excluded.whatsapp_number,
  delivery_zones = excluded.delivery_zones,
  is_active = true;

update public.branches
set is_active = false
where id <> '11111111-1111-4111-8111-111111111111';

-- This project made category slugs unique for the whole database.
-- Al Taj needs its own biryani and pulao rows, so uniqueness is per kitchen.
alter table public.categories drop constraint if exists categories_slug_key;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'categories_branch_id_slug_key'
      and conrelid = 'public.categories'::regclass
  ) then
    alter table public.categories
      add constraint categories_branch_id_slug_key unique (branch_id, slug);
  end if;
end $$;

insert into public.categories (id, branch_id, slug, name_en, name_ar, sort_order) values
  ('22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-111111111111', 'biryani', 'Chicken & Mutton Biryani', 'برياني دجاج ولحم', 1),
  ('22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-111111111111', 'pulao', 'Chicken & Mutton Pulao', 'بلاو دجاج ولحم', 2),
  ('22222222-2222-4222-8222-000000000004', '11111111-1111-4111-8111-111111111111', 'house', 'Harees & Zarda', 'هريس وزرطة', 3),
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-111111111111', 'iftar', 'Ramadan Iftar', 'وجبة الإفطار', 4)
on conflict (id) do update set
  branch_id = excluded.branch_id,
  slug = excluded.slug,
  name_en = excluded.name_en,
  name_ar = excluded.name_ar,
  sort_order = excluded.sort_order;

insert into public.menu_items (
  id, branch_id, category_id, slug, name_en, name_ar, description_en, description_ar,
  image_url, base_price_aed, is_deg_or_catering, serves_pax, serves_pax_ar, is_available, tags
) values
  (
    '33333333-3333-4333-8333-000000000001', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000002',
    'chicken-biryani', 'Chicken Biryani', 'برياني دجاج',
    'Chicken biryani from the Al Taj Al Ramady board. Board sizes are 1200g, 1100g, 900g, and 700g. The sticker shows AED 10, 15, and 20, so the cart uses 700g, 900g, and 1200g.',
    'برياني دجاج من لوحة التاج الرمادي. المقاسات على اللوحة: ١٢٠٠ غ و١١٠٠ غ و٩٠٠ غ و٧٠٠ غ. الملصق يعرض ١٠ و١٥ و٢٠ درهماً، والسلة تستخدم ٧٠٠ و٩٠٠ و١٢٠٠ غ.',
    '/dishes/chicken-biryani.jpg', 10, false, '700g–1200g', '٧٠٠–١٢٠٠ غ', true, array['bestseller','chicken','biryani']
  ),
  (
    '33333333-3333-4333-8333-000000000002', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000002',
    'mutton-biryani', 'Mutton Biryani', 'برياني لحم',
    'Mutton biryani from the Al Taj Al Ramady board. Board sizes are 1200g, 1100g, 900g, and 700g. The sticker shows AED 10, 15, and 20, so the cart uses 700g, 900g, and 1200g.',
    'برياني لحم من لوحة التاج الرمادي. المقاسات على اللوحة: ١٢٠٠ غ و١١٠٠ غ و٩٠٠ غ و٧٠٠ غ. الملصق يعرض ١٠ و١٥ و٢٠ درهماً، والسلة تستخدم ٧٠٠ و٩٠٠ و١٢٠٠ غ.',
    '/dishes/mutton-biryani.jpg', 10, false, '700g–1200g', '٧٠٠–١٢٠٠ غ', true, array['bestseller','mutton','biryani']
  ),
  (
    '33333333-3333-4333-8333-000000000003', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000003',
    'chicken-pulao', 'Chicken Pulao', 'بلاو دجاج',
    'Chicken pulao from the Al Taj Al Ramady board. Board sizes are 1200g, 1100g, 900g, and 700g. The sticker shows AED 10, 15, and 20, so the cart uses 700g, 900g, and 1200g.',
    'بلاو دجاج من لوحة التاج الرمادي. المقاسات على اللوحة: ١٢٠٠ غ و١١٠٠ غ و٩٠٠ غ و٧٠٠ غ. الملصق يعرض ١٠ و١٥ و٢٠ درهماً، والسلة تستخدم ٧٠٠ و٩٠٠ و١٢٠٠ غ.',
    '/dishes/chicken-pulao.jpg', 10, false, '700g–1200g', '٧٠٠–١٢٠٠ غ', true, array['chicken','pulao']
  ),
  (
    '33333333-3333-4333-8333-000000000004', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000003',
    'mutton-pulao', 'Mutton Pulao', 'بلاو لحم',
    'Mutton pulao from the Al Taj Al Ramady board. Board sizes are 1200g, 1100g, 900g, and 700g. The sticker shows AED 10, 15, and 20, so the cart uses 700g, 900g, and 1200g.',
    'بلاو لحم من لوحة التاج الرمادي. المقاسات على اللوحة: ١٢٠٠ غ و١١٠٠ غ و٩٠٠ غ و٧٠٠ غ. الملصق يعرض ١٠ و١٥ و٢٠ درهماً، والسلة تستخدم ٧٠٠ و٩٠٠ و١٢٠٠ غ.',
    '/dishes/mutton-pulao.jpg', 10, false, '700g–1200g', '٧٠٠–١٢٠٠ غ', true, array['mutton','pulao']
  ),
  (
    '33333333-3333-4333-8333-000000000005', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000004',
    'harees', 'Harees', 'هريس',
    'Harees from the board. The daily sticker shows AED 5 and 10. The Ramadan board adds AED 15.',
    'هريس من اللوحة. الملصق اليومي ٥ و١٠ دراهم، ولوحة رمضان تضيف ١٥ درهماً.',
    '/dishes/harees.jpg', 5, false, 'AED 5 / 10 / 15', '٥ / ١٠ / ١٥ د.إ', true, array['bestseller','harees','house']
  ),
  (
    '33333333-3333-4333-8333-000000000006', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000004',
    'zarda', 'Zarda', 'زرطة',
    'Sweet zarda rice from the board, printed at AED 5 and AED 10.',
    'أرز الزرطة الحلو من اللوحة، بسعر ٥ و١٠ دراهم.',
    '/dishes/zarda.jpg', 5, false, 'AED 5 / 10', '٥ / ١٠ د.إ', true, array['sweet','house']
  ),
  (
    '33333333-3333-4333-8333-000000000007', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001',
    'iftar-mutton-biryani', 'Iftar · Mutton Biryani', 'إفطار · برياني لحم',
    'Ramadan iftar meal. Mutton biryani with one laban and two dates.',
    'وجبة إفطار رمضانية. برياني لحم مع لبن وتمرين.',
    '/dishes/iftar-mutton-biryani.jpg', 5.5, false, '1 laban, 2 dates', 'لبن واحد وتمرين', true, array['iftar','mutton','biryani']
  ),
  (
    '33333333-3333-4333-8333-000000000008', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001',
    'iftar-mutton-pulao', 'Iftar · Mutton Pulao', 'إفطار · بلاو لحم',
    'Ramadan iftar meal. Mutton pulao with one laban and two dates.',
    'وجبة إفطار رمضانية. بلاو لحم مع لبن وتمرين.',
    '/dishes/iftar-mutton-pulao.jpg', 5.5, false, '1 laban, 2 dates', 'لبن واحد وتمرين', true, array['iftar','mutton','pulao']
  ),
  (
    '33333333-3333-4333-8333-000000000009', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001',
    'iftar-chicken-biryani', 'Iftar · Chicken Biryani', 'إفطار · برياني دجاج',
    'Ramadan iftar meal. Chicken biryani with one laban and two dates.',
    'وجبة إفطار رمضانية. برياني دجاج مع لبن وتمرين.',
    '/dishes/iftar-chicken-biryani.jpg', 5.5, false, '1 laban, 2 dates', 'لبن واحد وتمرين', true, array['iftar','chicken','biryani']
  ),
  (
    '33333333-3333-4333-8333-000000000010', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001',
    'iftar-chicken-pulao', 'Iftar · Chicken Pulao', 'إفطار · بلاو دجاج',
    'Ramadan iftar meal. Chicken pulao with one laban and two dates.',
    'وجبة إفطار رمضانية. بلاو دجاج مع لبن وتمرين.',
    '/dishes/iftar-chicken-pulao.jpg', 5.5, false, '1 laban, 2 dates', 'لبن واحد وتمرين', true, array['iftar','chicken','pulao']
  )
on conflict (id) do update set
  branch_id = excluded.branch_id,
  category_id = excluded.category_id,
  slug = excluded.slug,
  name_en = excluded.name_en,
  name_ar = excluded.name_ar,
  description_en = excluded.description_en,
  description_ar = excluded.description_ar,
  image_url = excluded.image_url,
  base_price_aed = excluded.base_price_aed,
  is_deg_or_catering = excluded.is_deg_or_catering,
  serves_pax = excluded.serves_pax,
  serves_pax_ar = excluded.serves_pax_ar,
  is_available = excluded.is_available,
  tags = excluded.tags;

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
on conflict (id) do update set
  branch_id = excluded.branch_id,
  title_en = excluded.title_en,
  title_ar = excluded.title_ar,
  subtitle_en = excluded.subtitle_en,
  subtitle_ar = excluded.subtitle_ar,
  badge_en = excluded.badge_en,
  badge_ar = excluded.badge_ar,
  original_price_aed = excluded.original_price_aed,
  offer_price_aed = excluded.offer_price_aed,
  cta_type = excluded.cta_type,
  whatsapp_text_en = excluded.whatsapp_text_en,
  whatsapp_text_ar = excluded.whatsapp_text_ar,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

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

do $$
begin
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
exception
  when insufficient_privilege then
    raise notice 'Menu photo bucket was not created. Create a public bucket named menu-images in Storage.';
end $$;

-- After Authentication → Users has the owner account, run this once
-- with that user's UUID:
-- insert into public.staff_roles (user_id, branch_id, role)
-- values ('PASTE-USER-UUID', '11111111-1111-4111-8111-111111111111', 'admin')
-- on conflict (user_id, branch_id) do update set role = 'admin';

select name_en, whatsapp_number,
  (select count(*) from public.menu_items where branch_id = branches.id) as dishes,
  (select count(*) from public.offers where branch_id = branches.id) as offers
from public.branches
where id = '11111111-1111-4111-8111-111111111111';
