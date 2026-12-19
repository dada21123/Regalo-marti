-- Esegui questo script nell'SQL Editor del tuo progetto Supabase.
create extension if not exists pgcrypto;

create table if not exists public.reader_devices (
  id uuid primary key default gen_random_uuid(),
  reader_id text not null unique,
  display_name text not null default 'Lettore',
  device_type text,
  browser text,
  reading_starts integer not null default 0 check (reading_starts >= 0),
  last_started_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reading_events (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.reader_devices(id) on delete cascade,
  started_at timestamptz not null default now()
);

alter table public.reader_devices enable row level security;
alter table public.reading_events enable row level security;

-- Nessuna lettura anonima delle tabelle. Solo utenti autenticati possono vedere/modificare.
drop policy if exists "Admins can read reader devices" on public.reader_devices;
create policy "Admins can read reader devices" on public.reader_devices
for select to authenticated using (true);

drop policy if exists "Admins can rename reader devices" on public.reader_devices;
create policy "Admins can rename reader devices" on public.reader_devices
for update to authenticated using (true) with check (true);

drop policy if exists "Admins can read reading events" on public.reading_events;
create policy "Admins can read reading events" on public.reading_events
for select to authenticated using (true);

revoke all on public.reader_devices from anon, authenticated;
grant select, update on public.reader_devices to authenticated;
revoke all on public.reading_events from anon, authenticated;
grant select on public.reading_events to authenticated;

-- L'RPC è invocabile senza login perché deve poter registrare il click.
-- Accetta solo ID casuale + categoria generica; non registra IP, posizione o fingerprint.
create or replace function public.record_reading_start(
  p_reader_id text,
  p_device_type text,
  p_browser text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_device_id uuid;
begin
  if p_reader_id is null or length(p_reader_id) < 12 or length(p_reader_id) > 100 then
    raise exception 'Invalid reader id';
  end if;

  insert into public.reader_devices(reader_id, device_type, browser, reading_starts, last_started_at)
  values (p_reader_id, left(coalesce(p_device_type, 'Unknown'), 30), left(coalesce(p_browser, 'Unknown'), 30), 1, now())
  on conflict (reader_id) do update
    set device_type = excluded.device_type,
        browser = excluded.browser,
        reading_starts = public.reader_devices.reading_starts + 1,
        last_started_at = now()
  returning id into v_device_id;

  insert into public.reading_events(device_id) values (v_device_id);
end;
$$;

revoke all on function public.record_reading_start(text,text,text) from public;
grant execute on function public.record_reading_start(text,text,text) to anon, authenticated;
