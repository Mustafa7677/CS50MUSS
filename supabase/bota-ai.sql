-- © 2026 AO17 командасы. All Rights Reserved.
-- AO17 «Бота 2» (supabase/functions/bota-ai): бір пайдаланушыға күніне сұрақ шектеуі. Қайта іске қосуға жарамды.
-- Supabase SQL Editor-да бір рет іске қосылады (docs/BOTA-2.md). Кестеде тек пайдаланушының id-і, күн және сан: сұрақтың мәтіні сақталмайды.
create table if not exists public.ao_bota_ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default (now() at time zone 'Asia/Almaty')::date,
  n integer not null default 0,
  primary key (user_id, day)
);
alter table public.ao_bota_ai_usage enable row level security;
revoke all on public.ao_bota_ai_usage from anon, authenticated;

-- Бір сұрақ алу: шектеуден аспаса true. Тек service_role (функция) шақырады.
create or replace function public.ao_bota_ai_take(p_user uuid, p_limit integer)
returns boolean
language plpgsql security definer set search_path = public as $$
declare got integer;
begin
  insert into public.ao_bota_ai_usage(user_id, n) values (p_user, 1)
  on conflict (user_id, day) do update set n = ao_bota_ai_usage.n + 1
  where ao_bota_ai_usage.n < greatest(1, least(coalesce(p_limit, 20), 200))
  returning n into got;
  -- ескі жазбалар: 30 күннен ескісін тазалау
  delete from public.ao_bota_ai_usage where day < (now() at time zone 'Asia/Almaty')::date - 30;
  return got is not null;
end $$;
revoke all on function public.ao_bota_ai_take(uuid, integer) from public, anon, authenticated;
grant execute on function public.ao_bota_ai_take(uuid, integer) to service_role;
