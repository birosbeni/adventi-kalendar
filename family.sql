-- ============================================================
--  Családi naptárak (apa/ és anya/ oldal) – egyirányú naptár:
--  Kata (1-es) tölti, a család (2-es) nyitja – mindketten a saját titkos linkjükkel lépnek be.
--  Abban a Supabase projektben futtasd, ahol a supabase.sql már lefutott
--  (az _advent_year és a settings tábla miatt). A dátum itt mindig budapesti idő szerinti.
--  Többször is lefuttatható, nem töröl adatot. A többi naptárt nem érinti.
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.fam_calendars (
  cal              text primary key,
  editor_pin_hash  text,
  viewer_pin_hash  text
);

create table if not exists public.fam_gifts (
  cal        text not null references public.fam_calendars(cal) on delete cascade,
  day        int  not null check (day between 1 and 24),
  body       text,
  image      text,
  updated_at timestamptz not null default now(),
  primary key (cal, day)
);

create table if not exists public.fam_opens (
  cal       text not null references public.fam_calendars(cal) on delete cascade,
  day       int  not null check (day between 1 and 24),
  opened_at timestamptz not null default now(),
  primary key (cal, day)
);

insert into public.fam_calendars(cal) values ('apa'), ('anya') on conflict do nothing;

alter table public.fam_calendars enable row level security;
alter table public.fam_gifts     enable row level security;
alter table public.fam_opens     enable row level security;
revoke all on public.fam_calendars, public.fam_gifts, public.fam_opens from anon, authenticated;

-- ---------- Belső segédek ----------
-- Saját "mai nap" (mindig Budapest), hogy a kétszemélyes naptár időzóna-beállítása ne hasson ide.
create or replace function public._fam_today() returns date
language sql stable as $$
  select coalesce(
    (select v::date from public.settings where k = 'fake_today'),
    (now() at time zone 'Europe/Budapest')::date)
$$;

create or replace function public._fam_unlocked(p_day int) returns boolean
language sql stable as $$
  select public._fam_today() >= make_date(public._advent_year(), 12, p_day)
$$;

create or replace function public._fam_has_gift(p_cal text, p_day int) returns boolean
language sql stable as $$
  select exists (select 1 from public.fam_gifts g where g.cal = p_cal and g.day = p_day
                  and (coalesce(g.body, '') <> '' or g.image is not null))
$$;

create or replace function public._fam_opened(p_cal text, p_day int) returns boolean
language sql stable as $$
  select exists (select 1 from public.fam_opens o where o.cal = p_cal and o.day = p_day)
$$;

-- 1 = Kata (tölti), 2 = család (nézi). Visszaadja az id-t, ha a PIN jó.
create or replace function public._fam_auth(p_cal text, p_id int, p_pin text) returns int
language plpgsql stable security definer set search_path = public, extensions as $$
declare c public.fam_calendars; v_hash text;
begin
  select * into c from public.fam_calendars where cal = p_cal;
  if not found or p_id not in (1, 2) then raise exception 'NO_PERSON'; end if;
  v_hash := case p_id when 1 then c.editor_pin_hash else c.viewer_pin_hash end;
  if v_hash is null then raise exception 'NO_PIN'; end if;
  if v_hash <> crypt(coalesce(p_pin, ''), v_hash) then raise exception 'BAD_PIN'; end if;
  return p_id;
end $$;

-- ---------- Nyilvános függvények (RPC) ----------
create or replace function public.fam_list_people(p_cal text)
returns table (id int, has_pin boolean)
language sql stable security definer set search_path = public as $$
  select x.id, x.h from public.fam_calendars c,
    lateral (values (1, c.editor_pin_hash is not null), (2, c.viewer_pin_hash is not null)) x(id, h)
  where c.cal = p_cal order by x.id
$$;

-- Belépés a személyes link titkos kulcsával. A kulcsokat csak SQL-ből lehet beállítani
-- (lásd README), az oldalról nem – így senki nem tud "lefoglalni" egy naptárt.
create or replace function public.fam_login(p_cal text, p_id int, p_pin text) returns json
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public._fam_auth(p_cal, p_id, p_pin);
  return json_build_object('id', p_id, 'today', public._fam_today(), 'year', public._advent_year());
end $$;

-- A család naptára
create or replace function public.fam_my_calendar(p_cal text, p_id int, p_pin text) returns json
language plpgsql security definer set search_path = public, extensions as $$
begin
  if public._fam_auth(p_cal, p_id, p_pin) <> 2 then raise exception 'FORBIDDEN'; end if;
  return json_build_object(
    'today', public._fam_today(),
    'days', (
      select json_agg(json_build_object(
        'day', d,
        'date_reached', public._fam_unlocked(d),
        'has_gift', public._fam_has_gift(p_cal, d),
        'unlocked', public._fam_unlocked(d) and (public._fam_has_gift(p_cal, d) or public._fam_opened(p_cal, d)),
        'opened', public._fam_opened(p_cal, d)) order by d)
      from generate_series(1, 24) d));
end $$;

create or replace function public.fam_open_day(p_cal text, p_id int, p_pin text, p_day int) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare g public.fam_gifts;
begin
  if public._fam_auth(p_cal, p_id, p_pin) <> 2 then raise exception 'FORBIDDEN'; end if;
  if p_day not between 1 and 24 then raise exception 'BAD_DAY'; end if;
  if not public._fam_unlocked(p_day) then raise exception 'LOCKED'; end if;
  if not public._fam_opened(p_cal, p_day) and not public._fam_has_gift(p_cal, p_day) then
    raise exception 'EMPTY';
  end if;
  insert into public.fam_opens(cal, day) values (p_cal, p_day) on conflict do nothing;
  select * into g from public.fam_gifts where cal = p_cal and day = p_day;
  return json_build_object('day', p_day, 'body', g.body, 'image', g.image);
end $$;

-- Kata nézete
create or replace function public.fam_given_list(p_cal text, p_id int, p_pin text) returns json
language plpgsql security definer set search_path = public, extensions as $$
begin
  if public._fam_auth(p_cal, p_id, p_pin) <> 1 then raise exception 'FORBIDDEN'; end if;
  return (
    select json_agg(json_build_object(
      'day', d,
      'locked', public._fam_opened(p_cal, d),
      'has_text', coalesce(g.body, '') <> '',
      'has_image', g.image is not null) order by d)
    from generate_series(1, 24) d
    left join public.fam_gifts g on g.cal = p_cal and g.day = d);
end $$;

create or replace function public.fam_given_day(p_cal text, p_id int, p_pin text, p_day int) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare g public.fam_gifts;
begin
  if public._fam_auth(p_cal, p_id, p_pin) <> 1 then raise exception 'FORBIDDEN'; end if;
  select * into g from public.fam_gifts where cal = p_cal and day = p_day;
  return json_build_object('day', p_day, 'body', g.body, 'image', g.image,
                           'locked', public._fam_opened(p_cal, p_day));
end $$;

create or replace function public.fam_save_gift(p_cal text, p_id int, p_pin text, p_day int, p_body text, p_image text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if public._fam_auth(p_cal, p_id, p_pin) <> 1 then raise exception 'FORBIDDEN'; end if;
  if p_day not between 1 and 24 then raise exception 'BAD_DAY'; end if;
  if public._fam_opened(p_cal, p_day) then raise exception 'ALREADY_OPEN'; end if;
  if length(coalesce(p_body, '')) > 5000 then raise exception 'TEXT_TOO_LONG'; end if;
  if p_image is not null and (p_image !~ '^data:image/(jpeg|png|webp|gif);base64,'
                              or length(p_image) > 4000000) then
    raise exception 'BAD_IMAGE';
  end if;
  if coalesce(btrim(p_body), '') = '' and p_image is null then
    delete from public.fam_gifts where cal = p_cal and day = p_day;
  else
    insert into public.fam_gifts(cal, day, body, image, updated_at)
    values (p_cal, p_day, p_body, p_image, now())
    on conflict (cal, day) do update
      set body = excluded.body, image = excluded.image, updated_at = now();
  end if;
end $$;

-- ---------- Jogosultságok ----------
revoke execute on function public._fam_auth(text, int, text), public._fam_has_gift(text, int),
  public._fam_today(), public._fam_unlocked(int),
  public._fam_opened(text, int) from public, anon, authenticated;
revoke execute on function
  public.fam_list_people(text), public.fam_login(text, int, text), public.fam_my_calendar(text, int, text),
  public.fam_open_day(text, int, text, int), public.fam_given_list(text, int, text),
  public.fam_given_day(text, int, text, int), public.fam_save_gift(text, int, text, int, text, text)
  from public;
grant execute on function
  public.fam_list_people(text), public.fam_login(text, int, text), public.fam_my_calendar(text, int, text),
  public.fam_open_day(text, int, text, int), public.fam_given_list(text, int, text),
  public.fam_given_day(text, int, text, int), public.fam_save_gift(text, int, text, int, text, text)
  to anon, authenticated;
