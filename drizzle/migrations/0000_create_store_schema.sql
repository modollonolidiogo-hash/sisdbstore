create type public.app_role as enum ('admin', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  tutorial_watched boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant update (display_name, tutorial_watched) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Signed-in users can read profiles" on public.profiles for select to authenticated using (true);
create policy "Users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.store_apps (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  icon_url text,
  screenshots text[] not null default '{}',
  download_url text not null,
  version text not null default '1.0',
  developer text not null default '',
  downloads integer not null default 0,
  created_by uuid,
  legacy_id text,
  legacy_owner_id text,
  created_at timestamptz not null default now()
);
create index store_apps_created_by_idx on public.store_apps (created_by);
create index store_apps_created_at_idx on public.store_apps (created_at desc);
grant select on public.store_apps to authenticated;
grant insert (name, description, icon_url, screenshots, download_url, version, developer, created_by) on public.store_apps to authenticated;
grant update (name, description, icon_url, screenshots, download_url, version, developer) on public.store_apps to authenticated;
grant all on public.store_apps to service_role;
alter table public.store_apps enable row level security;
create policy "Signed-in users can read apps" on public.store_apps for select to authenticated using (true);
create policy "Users publish own apps" on public.store_apps for insert to authenticated with check (created_by = auth.uid());
create policy "Owners update own apps" on public.store_apps for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

create table public.app_versions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.store_apps(id) on delete cascade,
  version text not null,
  notes text not null default '',
  download_url text not null default '',
  created_by uuid,
  created_at timestamptz not null default now()
);
create index app_versions_app_id_idx on public.app_versions (app_id, created_at desc);
grant select on public.app_versions to authenticated;
grant insert (app_id, version, notes, download_url, created_by) on public.app_versions to authenticated;
grant all on public.app_versions to service_role;
alter table public.app_versions enable row level security;
create policy "Signed-in users can read versions" on public.app_versions for select to authenticated using (true);
create policy "Owners add versions to own apps" on public.app_versions for insert to authenticated
  with check (created_by = auth.uid() and exists (select 1 from public.store_apps a where a.id = app_id and a.created_by = auth.uid()));

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.store_apps(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  user_name text not null default '',
  created_by uuid,
  legacy_owner_id text,
  created_at timestamptz not null default now()
);
create index reviews_app_id_idx on public.reviews (app_id, created_at desc);
create index reviews_created_by_idx on public.reviews (created_by);
create unique index reviews_one_per_user_idx on public.reviews (app_id, created_by) where created_by is not null;
grant select on public.reviews to authenticated;
grant insert (app_id, rating, comment, user_name, created_by) on public.reviews to authenticated;
grant update (rating, comment, user_name) on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "Signed-in users can read reviews" on public.reviews for select to authenticated using (true);
create policy "Users add own reviews" on public.reviews for insert to authenticated with check (created_by = auth.uid());
create policy "Users update own reviews" on public.reviews for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

create view public.app_ratings with (security_invoker = true) as
  select app_id, avg(rating)::float8 as avg, count(*)::int as count from public.reviews group by app_id;
grant select on public.app_ratings to authenticated;
grant select on public.app_ratings to service_role;

create table public.moderation_notices (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  target_user_id uuid,
  target_email text,
  target_name text,
  app_name text,
  reason text not null,
  actor_id uuid,
  actor_name text,
  created_at timestamptz not null default now()
);
create index moderation_notices_target_idx on public.moderation_notices (target_user_id);
grant select on public.moderation_notices to authenticated;
grant all on public.moderation_notices to service_role;
alter table public.moderation_notices enable row level security;
create policy "Admins and targets read notices" on public.moderation_notices for select to authenticated
  using (target_user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create or replace function public.increment_downloads(_app_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.store_apps set downloads = downloads + 1 where id = _app_id
$$;
revoke execute on function public.increment_downloads(uuid) from public, anon;
grant execute on function public.increment_downloads(uuid) to authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'display_name', ''),
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      split_part(coalesce(new.email, 'Usuário'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.grant_store_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null
     and lower(coalesce(new.email, '')) in ('modollonolidiogo@gmail.com', 'modollonolidiogo4@gmail.com') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.grant_store_admin() from public, anon, authenticated;

create trigger on_auth_user_created_profile after insert on auth.users
  for each row execute function public.handle_new_user();
create trigger on_auth_user_confirmed_admin after insert or update of email_confirmed_at on auth.users
  for each row execute function public.grant_store_admin();