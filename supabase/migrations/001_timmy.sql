-- Timmy GUI: database
-- Plak dit in Supabase > SQL Editor > New query en klik op Run.

-- Profielen (één per account)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text,
  last_name text,
  username text unique,
  phone text,
  birth_date date,
  avatar_url text,
  plan text not null default 'free' check (plan in ('free','pro','super','black')),
  terms_accepted_at timestamptz,
  lessons jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[a-z0-9_]{3,20}$'),
  constraint adults_only check (birth_date is null or birth_date <= (current_date - interval '18 years')),
  constraint avatar_size check (avatar_url is null or length(avatar_url) < 200000)
);
alter table public.profiles enable row level security;
drop policy if exists "profiel lezen" on public.profiles;
create policy "profiel lezen" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiel wijzigen" on public.profiles;
create policy "profiel wijzigen" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- Gebruikers mogen hun abonnement (plan) niet zelf veranderen
revoke update on public.profiles from authenticated, anon;
grant update (first_name, last_name, username, phone, birth_date, avatar_url, terms_accepted_at, lessons) on public.profiles to authenticated;

-- Nieuw account -> profiel maken (met 18+-controle)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  b date := nullif(m->>'birth_date', '')::date;
  full_name text := coalesce(m->>'full_name', m->>'name', '');
begin
  if b is not null and b > current_date - interval '18 years' then
    raise exception 'under_18';
  end if;
  insert into public.profiles (id, first_name, last_name, username, phone, birth_date, terms_accepted_at, avatar_url)
  values (
    new.id,
    coalesce(nullif(m->>'first_name', ''), nullif(split_part(full_name, ' ', 1), '')),
    coalesce(nullif(m->>'last_name', ''), nullif(trim(substr(full_name, length(split_part(full_name, ' ', 1)) + 1)), '')),
    nullif(lower(m->>'username'), ''),
    nullif(m->>'phone', ''),
    b,
    case when (m->>'terms') = 'true' and (m->>'adult') = 'true' then now() end,
    null
  );
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Is een gebruikersnaam nog vrij? (zegt alleen ja/nee)
create or replace function public.username_available(u text) returns boolean
language sql security definer set search_path = public stable as $$
  select not exists (select 1 from public.profiles where username = lower(u));
$$;
grant execute on function public.username_available(text) to anon, authenticated;

-- Chats
create table if not exists public.chats (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default '',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint chat_size check (pg_column_size(data) < 2000000)
);
create index if not exists chats_user_idx on public.chats (user_id, updated_at desc);
alter table public.chats enable row level security;
drop policy if exists "eigen chats" on public.chats;
create policy "eigen chats" on public.chats for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Gebruik per dag (alleen de server mag tellen)
create table if not exists public.usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  spent bigint not null default 0, -- verbruik in miljoensten van een dollar (echte AI-kosten)
  primary key (user_id, day)
);
alter table public.usage enable row level security;
drop policy if exists "eigen gebruik lezen" on public.usage;
create policy "eigen gebruik lezen" on public.usage for select using (auth.uid() = user_id);

-- Telt het verbruik van één vraag op (grotere vraag = meer verbruik)
create or replace function public.add_spend(uid uuid, amount bigint) returns bigint
language sql security definer set search_path = public as $$
  insert into public.usage (user_id, day, spent) values (uid, current_date, greatest(amount, 0))
  on conflict (user_id, day) do update set spent = public.usage.spent + greatest(excluded.spent, 0)
  returning spent;
$$;
revoke execute on function public.add_spend(uuid, bigint) from public, anon, authenticated;
grant execute on function public.add_spend(uuid, bigint) to service_role;


-- ---------- Uitnodigingssleutels voor het Black-abonnement ----------
-- Alleen jij (in de SQL Editor) kunt sleutels maken. Gebruikers kunnen ze alleen inwisselen via de app.
create extension if not exists pgcrypto;
create table if not exists public.invite_keys (
  code_hash text primary key,
  note text,
  created_at timestamptz not null default now(),
  used_by uuid references auth.users on delete set null,
  used_at timestamptz
);
alter table public.invite_keys enable row level security; -- geen policies: niemand kan de tabel lezen via de app

-- Maak een nieuwe sleutel:  select public.make_invite_key('voor Sam');
create or replace function public.make_invite_key(note text default null) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare k text := 'TG-' || upper(encode(gen_random_bytes(4),'hex')) || '-' || upper(encode(gen_random_bytes(4),'hex'));
begin
  insert into public.invite_keys (code_hash, note) values (encode(digest(k,'sha256'),'hex'), note);
  return k;
end $$;
revoke execute on function public.make_invite_key(text) from public, anon, authenticated;
grant execute on function public.make_invite_key(text) to service_role;

-- Wordt aangeroepen door de server (edge function), nooit direct door gebruikers
create or replace function public.redeem_invite(uid uuid, k text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare h text := encode(digest(upper(trim(k)),'sha256'),'hex');
begin
  update public.invite_keys set used_by = uid, used_at = now() where code_hash = h and used_by is null;
  if not found then return false; end if;
  update public.profiles set plan = 'black' where id = uid;
  return true;
end $$;
revoke execute on function public.redeem_invite(uuid, text) from public, anon, authenticated;
grant execute on function public.redeem_invite(uuid, text) to service_role;

-- Iemand handmatig Pro of Super geven (tot betalen werkt):
--   update public.profiles set plan = 'pro' where id = (select id from auth.users where email = 'iemand@gmail.com');
