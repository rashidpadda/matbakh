-- Site & SEO settings edited from the admin desk ("Site & SEO" tab).
-- One JSON document per branch. The app fills any missing field from its defaults.

create table if not exists public.site_settings (
  branch_id uuid primary key references public.branches (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "public reads site settings" on public.site_settings;
create policy "public reads site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "admin writes site settings" on public.site_settings;
create policy "admin writes site settings"
  on public.site_settings for all
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = site_settings.branch_id
        and staff.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.staff_roles staff
      where staff.user_id = auth.uid()
        and staff.branch_id = site_settings.branch_id
        and staff.role = 'admin'
    )
  );

-- "Website text" edits, keyed by message path, e.g. {"hero.order": {"en": "...", "ar": "..."}}.
alter table public.site_settings add column if not exists messages jsonb not null default '{}'::jsonb;
