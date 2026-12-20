-- © 2026 AO17 командасы. All Rights Reserved.
-- AO17 Academy — жабық оқу платформасы (Supabase / Postgres).
--
-- Орнату: Supabase → SQL Editor → осы файлды толық қойып, Run. Қайта іске қосуға болады (идемпотентті).
-- Ескі бұлттық синхрондауға (schema.sql, cs50kz_*) тиіспейді.
--
-- Рөлдер:
--   * admin   - жалғыз Super Admin. Рөлді тек service_role кілтімен ao_bootstrap_admin() береді,
--               және ол тек әлі бірде-бір admin жоқ кезде жұмыс істейді. Клиент рөлді өзгерте алмайды.
--   * teacher - мұғалім. Рөлді тек Super Admin береді (ao_admin_set_role). Өзі ашқан кластарды ғана басқарады
--               (ao_classes.owner): мазмұн ашу, оқушылар, нәтижелер; жабық мазмұнның бәрін көреді (сабаққа дайындалу үшін).
--   * student - Supabase Auth арқылы тіркелген кез келген адам (email + құпиясөз).
--
-- Рұқсат моделі:
--   * ao_pages        - жабық беттердің каталогы (жол, курс, атауы). tools/gate.py толтырады. Атаулар жария.
--   * ao_classes      - класс, қосылу коды (8 таңба) және шақыру токені (сілтеме үшін).
--   * ao_members      - класс мүшелері.
--   * ao_grants       - класқа не ашылғаны: бүкіл курс (scope=course) не жеке бет (scope=page),
--                       ашық/жабық және мерзімі (opens_at / closes_at). Бет деңгейіндегі жазба курс жазбасынан басым.
--   * ao_asset_refs   - жабық дерек файлдары (assets/data/*.js) қай беттерге керек ('*' - кез келген ашық бетке).
--   * ao_can_view()   - бір ғана шешуші функция: Edge Function (ao-content) мазмұнды тек осы true болғанда береді.
--   * ao_progress     - оқушының прогресі мен тест нәтижелері (өзі жазады, admin оқиды).
--   * ao_access_grants - жеке доступ: курс бір оқушыға ашылады (сатып алу, сынақ, грант, жазылым, пакет, қолмен),
--                       мерзімімен; кім, қашан, не үшін ашқаны жазылады. Тек Super Admin береді және жабады.
--   * ao_audit        - аудит журналы: доступ ашу/жабу, рөл өзгерту (кім, қашан, не).
--   * ao_assignments  - класқа берілген тапсырма (AO17 CS сабағы не сынағы, академия сабағы, мерзімі): мұғалім береді, мүше көреді;
--                       орындалғаны оқушы прогресінен есептеледі (assets/js/ao17-assign.js, assets/js/ao-acad.js).
--   * ao_tests        - мұғалімнің тест банкі (сұрақтар жауаптарымен). Оқушы бұл кестені оқи алмайды.
--   * ao_attempts     - тест әрекеттері: тек функциялар арқылы (ao_quiz_*), баға серверде қойылады.
--   * ao_notices      - класс хабарландырулары: мұғалім жазады, мүше оқиды.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ======================================================================== кестелер
create table if not exists public.ao_profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  display_name  text not null default '' check (length(display_name) <= 80),
  role          text not null default 'student' check (role in ('admin', 'teacher', 'student')),
  must_change_password boolean not null default false,
  created_at    timestamptz not null default now()
);

create table if not exists public.ao_classes (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (length(btrim(title)) between 1 and 80),
  join_code     text not null unique check (join_code ~ '^[2-9A-HJ-NP-Z]{8}$'),
  invite_token  text not null unique check (length(invite_token) = 32),
  join_open     boolean not null default true,      -- жаңа оқушылар қосыла ала ма
  archived      boolean not null default false,     -- мұрағатталған класс мүшелеріне ештеңе ашылмайды
  created_at    timestamptz not null default now()
);

create table if not exists public.ao_members (
  class_id   uuid not null references public.ao_classes(id) on delete cascade,
  user_id    uuid not null references public.ao_profiles(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index if not exists ao_members_user_idx on public.ao_members(user_id);

create table if not exists public.ao_pages (
  path    text primary key check (path ~ '^[a-z0-9][a-z0-9_./-]*\.html$' and position('..' in path) = 0),
  course  text not null check (course ~ '^[a-z0-9-]{1,32}$'),
  kind    text not null default 'lecture' check (kind in ('lecture', 'task', 'test', 'game', 'page')),
  title   text not null default '',
  sort    integer not null default 0
);
create index if not exists ao_pages_course_idx on public.ao_pages(course);

create table if not exists public.ao_grants (
  id         bigserial primary key,
  class_id   uuid not null references public.ao_classes(id) on delete cascade,
  scope      text not null check (scope in ('course', 'page')),
  target     text not null,
  open       boolean not null default true,
  opens_at   timestamptz,
  closes_at  timestamptz,
  updated_at timestamptz not null default now(),
  unique (class_id, scope, target),
  check (opens_at is null or closes_at is null or opens_at < closes_at)
);

create table if not exists public.ao_asset_refs (
  asset  text not null check (asset ~ '^assets/data/[A-Za-z0-9_.-]+\.js$'),
  page   text not null,                               -- ao_pages.path, 'course:<id>' (курстың кез келген ашық беті) не '*'
  primary key (asset, page)
);

create table if not exists public.ao_progress (
  user_id     uuid primary key references public.ao_profiles(id) on delete cascade,
  snapshot    jsonb not null default '{}'::jsonb check (octet_length(snapshot::text) <= 2000000),
  summary     jsonb not null default '{}'::jsonb check (octet_length(summary::text) <= 20000),
  updated_at  timestamptz not null default now()
);

-- ---------- мұғалім рөлі (2026-11): бұрыннан бар дерекқорда да осы жолдар жаңартады (идемпотентті)
alter table public.ao_profiles drop constraint if exists ao_profiles_role_check;
alter table public.ao_profiles add constraint ao_profiles_role_check check (role in ('admin', 'teacher', 'student'));
alter table public.ao_classes add column if not exists owner uuid references public.ao_profiles(id) on delete set null;   -- класты ашқан мұғалім
create index if not exists ao_classes_owner_idx on public.ao_classes(owner);

-- ---------- Super Admin басқару орталығы (AO17 2.0, control.html): аккаунтты бұғаттау. Бұғатталған аккаунт кіре алмайды
-- (auth.users.banned_until), сессиялары өшеді, ал әлі жарамды токенмен келсе де дерекқор ештеңе ашпайды (ao_blocked()).
alter table public.ao_profiles add column if not exists blocked_at timestamptz;
alter table public.ao_profiles add column if not exists blocked_reason text not null default '';
alter table public.ao_profiles drop constraint if exists ao_profiles_blocked_reason_check;
alter table public.ao_profiles add constraint ao_profiles_blocked_reason_check check (length(blocked_reason) <= 300);

-- ---------- тапсырмалар (2026-11): AO17 CS сабағы (сабақ id) не сынағы (режимі), мерзімімен
create table if not exists public.ao_assignments (
  id          bigserial primary key,
  class_id    uuid not null references public.ao_classes(id) on delete cascade,
  kind        text not null constraint ao_assignments_kind_check check (kind in ('lesson', 'test', 'acad')),
  target      text not null,
  title       text not null check (length(btrim(title)) between 1 and 160),
  due_at      timestamptz,
  created_by  uuid references public.ao_profiles(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  unique (class_id, kind, target)
);
create index if not exists ao_assignments_class_idx on public.ao_assignments(class_id);
-- Тапсырманың түрі мен нысанасы (2026-12: академия сабағы да). Бұрыннан бар дерекқорда ескі шектеулер (атауы автоматты:
-- ao_assignments_kind_check, ao_assignments_check) осы жолдармен ауыстырылады - идемпотентті.
--   lesson - AO17 CS сабағы «ao17-foundation.m01.l02»; test - сынақ режимі w1…w12, p1, p2, final;
--   acad   - академия сабағы «академия/сабақ» (assets/js/ao-catalog.js), мысалы «career/c03», «security/sec-1-caesar».
--   quiz   - мұғалімнің өз тесті «t<ao_tests.id>» (2026-12): серверде тексеріледі, төменде «мұғалім тесттері».
alter table public.ao_assignments drop constraint if exists ao_assignments_kind_check;
alter table public.ao_assignments add constraint ao_assignments_kind_check check (kind in ('lesson', 'test', 'acad', 'quiz'));
alter table public.ao_assignments drop constraint if exists ao_assignments_check;
alter table public.ao_assignments drop constraint if exists ao_assignments_target_check;
alter table public.ao_assignments add constraint ao_assignments_target_check check (
     (kind = 'lesson' and target ~ '^ao17-foundation\.m(0[1-9]|1[0-2])\.l(0[1-9]|10)$')
  or (kind = 'test' and target ~ '^(w([1-9]|1[0-2])|p1|p2|final)$')
  or (kind = 'acad' and target ~ '^[a-z0-9-]{1,32}/[a-z0-9-]{1,48}$')
  or (kind = 'quiz' and target ~ '^t[1-9][0-9]{0,11}$'));

-- ---------- жеке доступ (2026-12): класс арқылы емес, бір оқушыға - мерзімімен және негізімен
create table if not exists public.ao_access_grants (
  id          bigserial primary key,
  user_id     uuid not null references public.ao_profiles(id) on delete cascade,
  course      text not null check (course ~ '^[a-z0-9-]{1,32}$'),
  source      text not null check (source in ('purchase', 'trial', 'scholarship', 'subscription', 'bundle', 'manual')),
  status      text not null default 'active' check (status in ('active', 'suspended', 'revoked')),
  starts_at   timestamptz not null default now(),
  expires_at  timestamptz,
  granted_by  uuid references public.ao_profiles(id) on delete set null,
  reason      text not null default '' check (length(reason) <= 300),
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz,
  check (expires_at is null or expires_at > starts_at)
);
create index if not exists ao_access_grants_user_idx on public.ao_access_grants(user_id);
create index if not exists ao_access_grants_course_idx on public.ao_access_grants(course);

-- ---------- аудит журналы: тек SECURITY DEFINER функциялар жазады, тек Super Admin оқиды
create table if not exists public.ao_audit (
  id      bigserial primary key,
  at      timestamptz not null default now(),
  actor   uuid,
  action  text not null check (length(action) between 1 and 60),
  target  text not null default '' check (length(target) <= 200),
  detail  jsonb not null default '{}'::jsonb
);
create index if not exists ao_audit_at_idx on public.ao_audit(at desc);

-- ======================================================================== жаңа пайдаланушы → профиль
create or replace function public.ao_on_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.ao_profiles (id, email, display_name)
  values (new.id, new.email, coalesce(left(new.raw_user_meta_data->>'display_name', 80), ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;

drop trigger if exists ao_on_auth_user on auth.users;
create trigger ao_on_auth_user after insert or update of email on auth.users
  for each row execute function public.ao_on_auth_user();

-- Скрипттен бұрын ашылған аккаунттар (мысалы, Dashboard-та алдын ала жасалған әкімші): профильсіз қалмасын
insert into public.ao_profiles (id, email, display_name)
select u.id, u.email, coalesce(left(u.raw_user_meta_data->>'display_name', 80), '') from auth.users u
on conflict (id) do nothing;

-- ======================================================================== көмекшілер
-- Ағымдағы пайдаланушы бұғатталған ба (Super Admin бұғаттаған): бұғатталғанға рөл де, класс та, доступ та жұмыс істемейді
create or replace function public.ao_blocked()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ao_profiles where id = auth.uid() and blocked_at is not null);
$$;

-- Екі факторлы кіру (MFA, TOTP): Super Admin аутентификатор қосқаннан кейін оның әкімші құқығы тек екінші фактормен
-- расталған сессияда (JWT aal = aal2) жұмыс істейді. Құпиясөз ұрланса да, кодсыз әкімші функциясы ашылмайды.
-- Фактор жоқ әкімші бұрынғыдай жұмыс істейді (бірден құлыпталып қалмас үшін), басқару орталығы оны қосуды ұсынады.
create or replace function public.ao_mfa_ok()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'aal', '') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status::text = 'verified');
$$;

create or replace function public.ao_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ao_profiles where id = auth.uid() and role = 'admin' and blocked_at is null)
     and public.ao_mfa_ok();
$$;

-- Мұғалім де аутентификатор қосса (2026-12), оның құқығы (кластар, тест банкі, нәтижелер) тек кодпен расталған сессияда ашылады:
-- құпиясөзі ұрланған мұғалім аккаунты арқылы оқушылардың деректері мен бағалары өзгермейді. Фактор жоқ мұғалім бұрынғыдай.
create or replace function public.ao_is_teacher()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ao_profiles where id = auth.uid() and role = 'teacher' and blocked_at is null)
     and public.ao_mfa_ok();
$$;

-- Класты басқара ала ма: Super Admin - кез келгенін, мұғалім - тек өзі ашқанын (рөлі teacher болып тұрғанда)
create or replace function public.ao_can_manage(p_class uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.ao_is_admin()
      or (public.ao_is_teacher() and exists (select 1 from public.ao_classes where id = p_class and owner = auth.uid()));
$$;

-- Ағымдағы пайдаланушы осы кластың мүшесі ме (мұрағатталмаған класс). SECURITY DEFINER: оқушы ao_classes-ті RLS бойынша оқи алмайды
create or replace function public.ao_is_member(p_class uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ao_members m join public.ao_classes c on c.id = m.class_id
                 where m.class_id = p_class and m.user_id = auth.uid() and not c.archived) and not public.ao_blocked();
$$;

-- Жеке доступ қазір жарамды ма: белсенді, басталған, мерзімі бітпеген
create or replace function public.ao_access_valid(a public.ao_access_grants)
returns boolean language sql stable as $$
  select a.status = 'active' and now() >= a.starts_at and (a.expires_at is null or now() < a.expires_at);
$$;

-- Ағымдағы пайдаланушының осы курсқа жарамды жеке доступы бар ма
create or replace function public.ao_has_access(p_course text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ao_access_grants a where a.user_id = auth.uid() and a.course = p_course and public.ao_access_valid(a))
     and not public.ao_blocked();
$$;

create or replace function public.ao_log(p_action text, p_target text, p_detail jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.ao_audit (actor, action, target, detail) values (auth.uid(), p_action, left(coalesce(p_target, ''), 200), coalesce(p_detail, '{}'::jsonb));
$$;

-- 8 таңбалы код: адам шатастыратын 0/O, 1/I/L жоқ
create or replace function public.ao_rand_code(n int)
returns text language plpgsql volatile set search_path = public, extensions as $$
declare abc constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; b bytea := extensions.gen_random_bytes(n); s text := '';
begin
  for i in 0..n - 1 loop s := s || substr(abc, 1 + get_byte(b, i) % length(abc), 1); end loop;
  return s;
end $$;

create or replace function public.ao_rand_token()
returns text language sql volatile set search_path = public, extensions as $$
  select encode(extensions.gen_random_bytes(16), 'hex');
$$;

create or replace function public.ao_grant_active(g public.ao_grants)
returns boolean language sql stable as $$
  select g.open and (g.opens_at is null or now() >= g.opens_at) and (g.closes_at is null or now() < g.closes_at);
$$;

-- Бір класс үшін бет ашық па: бет жазбасы бар болса - сол, әйтпесе курс жазбасы, әйтпесе жабық.
create or replace function public.ao_class_allows(p_class uuid, p_path text, p_course text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (select public.ao_grant_active(g) from public.ao_grants g where g.class_id = p_class and g.scope = 'page' and g.target = p_path),
    (select public.ao_grant_active(g) from public.ao_grants g where g.class_id = p_class and g.scope = 'course' and g.target = p_course),
    false);
$$;

-- ЖАЛҒЫЗ ШЕШУШІ ФУНКЦИЯ: ағымдағы пайдаланушы осы жабық файлды көре ала ма.
create or replace function public.ao_can_view(p_path text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); pg public.ao_pages;
begin
  if uid is null or p_path is null or public.ao_blocked() then return false; end if;
  if public.ao_is_admin() or public.ao_is_teacher() then return true; end if;
  select * into pg from public.ao_pages where path = p_path;
  if found then
    return public.ao_has_access(pg.course) or exists (
      select 1 from public.ao_members m join public.ao_classes c on c.id = m.class_id
      where m.user_id = uid and not c.archived and public.ao_class_allows(c.id, pg.path, pg.course));
  end if;
  -- дерек файлы: оны қолданатын беттің бірі ашық болса
  return exists (
    select 1 from public.ao_asset_refs r
    where r.asset = p_path and (
      (r.page = '*' and (exists (
         select 1 from public.ao_members m join public.ao_classes c on c.id = m.class_id
         join public.ao_grants g on g.class_id = c.id
         where m.user_id = uid and not c.archived and public.ao_grant_active(g))
         or exists (select 1 from public.ao_access_grants a where a.user_id = uid and public.ao_access_valid(a))))
      or (r.page like 'course:%' and exists (
         select 1 from public.ao_pages p where p.course = substr(r.page, 8) and public.ao_can_view(p.path)))
      or (r.page <> '*' and r.page not like 'course:%' and public.ao_can_view(r.page))));
end $$;

-- ======================================================================== RLS
alter table public.ao_profiles   enable row level security;
alter table public.ao_classes    enable row level security;
alter table public.ao_members    enable row level security;
alter table public.ao_pages      enable row level security;
alter table public.ao_grants     enable row level security;
alter table public.ao_asset_refs enable row level security;
alter table public.ao_progress   enable row level security;
alter table public.ao_assignments enable row level security;
alter table public.ao_access_grants enable row level security;
alter table public.ao_audit enable row level security;

revoke all on public.ao_profiles, public.ao_classes, public.ao_members, public.ao_pages,
              public.ao_grants, public.ao_asset_refs, public.ao_progress, public.ao_assignments, public.ao_access_grants, public.ao_audit from anon, authenticated;

grant select on public.ao_pages to anon, authenticated;                      -- каталог жария (атаулар)
grant select on public.ao_profiles to authenticated;
grant update (display_name) on public.ao_profiles to authenticated;
grant select, insert, update, delete on public.ao_classes, public.ao_grants to authenticated;   -- RLS: тек admin
grant select, delete on public.ao_members to authenticated;                                     -- RLS: admin не өзі
grant select, insert, update on public.ao_progress to authenticated;
grant usage, select on sequence public.ao_grants_id_seq to authenticated;
grant select, insert, update, delete on public.ao_assignments to authenticated;   -- RLS: басқарушы жазады, мүше оқиды
grant usage, select on sequence public.ao_assignments_id_seq to authenticated;
grant select on public.ao_access_grants, public.ao_audit to authenticated;   -- жазу тек функциялар арқылы (ao_admin_grant_access т.б.)

drop policy if exists ao_pages_read on public.ao_pages;
create policy ao_pages_read on public.ao_pages for select using (true);

drop policy if exists ao_profiles_self on public.ao_profiles;
create policy ao_profiles_self on public.ao_profiles for select using (id = auth.uid() or public.ao_is_admin());
drop policy if exists ao_profiles_name on public.ao_profiles;
create policy ao_profiles_name on public.ao_profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Класс: Super Admin - бәрі; мұғалім - өз класы. Мұғалім класты басқа біреуге бере алмайды (with check: owner - өзі)
drop policy if exists ao_classes_admin on public.ao_classes;
create policy ao_classes_admin on public.ao_classes for all using (public.ao_can_manage(id))
  with check (public.ao_is_admin() or (public.ao_is_teacher() and owner = auth.uid()));

drop policy if exists ao_grants_admin on public.ao_grants;
create policy ao_grants_admin on public.ao_grants for all using (public.ao_can_manage(class_id)) with check (public.ao_can_manage(class_id));

drop policy if exists ao_members_read on public.ao_members;
create policy ao_members_read on public.ao_members for select using (user_id = auth.uid() or public.ao_can_manage(class_id));
drop policy if exists ao_members_delete on public.ao_members;
create policy ao_members_delete on public.ao_members for delete using (user_id = auth.uid() or public.ao_can_manage(class_id));

drop policy if exists ao_progress_read on public.ao_progress;
create policy ao_progress_read on public.ao_progress for select using (user_id = auth.uid() or public.ao_is_admin()
  or exists (select 1 from public.ao_members m where m.user_id = ao_progress.user_id and public.ao_can_manage(m.class_id)));
drop policy if exists ao_progress_ins on public.ao_progress;
create policy ao_progress_ins on public.ao_progress for insert with check (user_id = auth.uid() and not public.ao_blocked());
drop policy if exists ao_progress_upd on public.ao_progress;
create policy ao_progress_upd on public.ao_progress for update using (user_id = auth.uid()) with check (user_id = auth.uid() and not public.ao_blocked());

-- Тапсырма: класты басқаратын адам (Super Admin не класс иесі - мұғалім) береді, өзгертеді, өшіреді; класс мүшесі оқиды
drop policy if exists ao_assignments_manage on public.ao_assignments;
create policy ao_assignments_manage on public.ao_assignments for all using (public.ao_can_manage(class_id)) with check (public.ao_can_manage(class_id));
drop policy if exists ao_assignments_member on public.ao_assignments;
create policy ao_assignments_member on public.ao_assignments for select using (public.ao_is_member(class_id));

drop policy if exists ao_access_grants_read on public.ao_access_grants;
create policy ao_access_grants_read on public.ao_access_grants for select using (user_id = auth.uid() or public.ao_is_admin());
drop policy if exists ao_audit_read on public.ao_audit;
create policy ao_audit_read on public.ao_audit for select using (public.ao_is_admin());

-- ======================================================================== оқушы функциялары
-- Класқа қосылу: 8 таңбалы код не шақыру токені.
create or replace function public.ao_join(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c public.ao_classes;
begin
  if uid is null then raise exception 'кіру қажет' using errcode = '28000'; end if;
  if public.ao_blocked() then raise exception 'аккаунт бұғатталған' using errcode = '42501'; end if;
  perform public.ao_require_live();
  if p_code is null or length(p_code) not in (8, 32) then raise exception 'код қате' using errcode = '22023'; end if;
  select * into c from public.ao_classes
   where (join_code = upper(p_code) or invite_token = lower(p_code)) and not archived;
  if not found then raise exception 'код қате' using errcode = 'P0002'; end if;
  if exists (select 1 from public.ao_members where class_id = c.id and user_id = uid) then
    return jsonb_build_object('class_id', c.id, 'title', c.title, 'already', true);
  end if;
  if not c.join_open then raise exception 'класқа қосылу жабық' using errcode = '42501'; end if;
  insert into public.ao_members (class_id, user_id) values (c.id, uid);
  return jsonb_build_object('class_id', c.id, 'title', c.title, 'already', false);
end $$;

create or replace function public.ao_my_classes()
returns table (class_id uuid, title text, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.title, m.joined_at from public.ao_members m join public.ao_classes c on c.id = m.class_id
  where m.user_id = auth.uid() and not c.archived order by m.joined_at;
$$;

-- Оқушыға қазір ашық беттер (кабинетте тізім үшін; мазмұнды бермейді)
create or replace function public.ao_my_access()
returns table (path text, course text, kind text, title text, sort integer)
language sql stable security definer set search_path = public as $$
  select p.path, p.course, p.kind, p.title, p.sort from public.ao_pages p
  where public.ao_can_view(p.path) order by p.course, p.sort, p.path;
$$;

-- Оқушының тапсырмалары: мүшесі болып тұрған, мұрағатталмаған кластардан (класс атауымен)
create or replace function public.ao_my_assignments()
returns table (id bigint, class_id uuid, class_title text, kind text, target text, title text, due_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.id, a.class_id, c.title, a.kind, a.target, a.title, a.due_at, a.created_at
  from public.ao_assignments a
  join public.ao_classes c on c.id = a.class_id
  join public.ao_members m on m.class_id = a.class_id and m.user_id = auth.uid()
  where not c.archived
  order by a.due_at nulls last, a.created_at;
$$;

-- Оқушының жеке доступы (кабинетте): курс, негізі, мерзімі, жарамдылығы
create or replace function public.ao_my_access_grants()
returns table (course text, source text, status text, starts_at timestamptz, expires_at timestamptz, valid boolean)
language sql stable security definer set search_path = public as $$
  select a.course, a.source, a.status, a.starts_at, a.expires_at, public.ao_access_valid(a)
  from public.ao_access_grants a where a.user_id = auth.uid() order by a.created_at desc;
$$;

create or replace function public.ao_password_changed()
returns void language sql security definer set search_path = public as $$
  update public.ao_profiles set must_change_password = false where id = auth.uid();
$$;

-- ======================================================================== admin функциялары
create or replace function public.ao_require_admin()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ao_is_admin() then raise exception 'тек әкімші' using errcode = '42501'; end if;
end $$;

create or replace function public.ao_require_staff()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.ao_is_admin() or public.ao_is_teacher()) then raise exception 'тек мұғалім не әкімші' using errcode = '42501'; end if;
end $$;

create or replace function public.ao_require_manage(p_class uuid)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ao_can_manage(p_class) then raise exception 'бұл класты басқаруға рұқсат жоқ' using errcode = '42501'; end if;
end $$;

-- Класс ашу: Super Admin не мұғалім; иесі - ашқан адам
create or replace function public.ao_admin_class_create(p_title text)
returns public.ao_classes language plpgsql security definer set search_path = public as $$
declare r public.ao_classes;
begin
  perform public.ao_require_staff();
  perform public.ao_require_live();
  for i in 1..10 loop
    begin
      insert into public.ao_classes (title, join_code, invite_token, owner)
      values (btrim(p_title), public.ao_rand_code(8), public.ao_rand_token(), auth.uid()) returning * into r;
      return r;
    exception when unique_violation then null;  -- сирек код қақтығысы: қайталаймыз
    end;
  end loop;
  raise exception 'код жасалмады';
end $$;

create or replace function public.ao_admin_regen_codes(p_class uuid)
returns public.ao_classes language plpgsql security definer set search_path = public as $$
declare r public.ao_classes;
begin
  perform public.ao_require_manage(p_class);
  update public.ao_classes set join_code = public.ao_rand_code(8), invite_token = public.ao_rand_token()
   where id = p_class returning * into r;
  if not found then raise exception 'класс жоқ' using errcode = 'P0002'; end if;
  return r;
end $$;

create or replace function public.ao_admin_overview()
returns table (id uuid, title text, join_code text, invite_token text, join_open boolean, archived boolean,
               created_at timestamptz, members bigint, grants bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.ao_require_staff();
  return query
    select c.id, c.title, c.join_code, c.invite_token, c.join_open, c.archived, c.created_at,
           (select count(*) from public.ao_members m where m.class_id = c.id),
           (select count(*) from public.ao_grants g where g.class_id = c.id and public.ao_grant_active(g))
    from public.ao_classes c
    where public.ao_is_admin() or c.owner = auth.uid()   -- мұғалім: тек өз кластары
    order by c.archived, c.created_at desc;
end $$;

create or replace function public.ao_admin_members(p_class uuid)
returns table (user_id uuid, email text, display_name text, joined_at timestamptz,
               summary jsonb, snapshot jsonb, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.ao_require_manage(p_class);
  return query
    select p.id, p.email, p.display_name, m.joined_at, coalesce(pr.summary, '{}'::jsonb),
           coalesce(pr.snapshot, '{}'::jsonb), pr.updated_at
    from public.ao_members m join public.ao_profiles p on p.id = m.user_id
    left join public.ao_progress pr on pr.user_id = p.id
    where m.class_id = p_class order by p.display_name, p.email;
end $$;

-- Super Admin мұғалім тағайындайды не мұғалімдікті алады (teacher <-> student). Admin рөлін бұл функция бермейді және алмайды.
create or replace function public.ao_admin_set_role(p_email text, p_role text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.ao_profiles;
begin
  perform public.ao_require_admin();
  if p_role is null or p_role not in ('teacher', 'student') then raise exception 'рөл қате' using errcode = '22023'; end if;
  update public.ao_profiles set role = p_role where lower(email) = lower(btrim(p_email)) and role <> 'admin' returning * into r;
  if not found then raise exception 'пайдаланушы жоқ' using errcode = 'P0002'; end if;
  perform public.ao_log('role.set', r.email, jsonb_build_object('role', r.role));
  return jsonb_build_object('id', r.id, 'email', r.email, 'display_name', r.display_name, 'role', r.role);
end $$;

create or replace function public.ao_admin_teachers()
returns table (id uuid, email text, display_name text, classes bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.ao_require_admin();
  return query
    select p.id, p.email, p.display_name, (select count(*) from public.ao_classes c where c.owner = p.id)
    from public.ao_profiles p where p.role = 'teacher' order by p.display_name, p.email;
end $$;

-- Жеке доступ ашу (тек Super Admin): email бойынша оқушыға курс; p_days - күн саны, null - мерзімсіз
create or replace function public.ao_admin_grant_access(p_email text, p_course text, p_source text, p_days integer, p_reason text)
returns public.ao_access_grants language plpgsql security definer set search_path = public as $$
declare u public.ao_profiles; r public.ao_access_grants;
begin
  perform public.ao_require_admin();
  if p_source is null or p_source not in ('purchase', 'trial', 'scholarship', 'subscription', 'bundle', 'manual') then
    raise exception 'доступ негізі қате' using errcode = '22023'; end if;
  if p_days is not null and (p_days < 1 or p_days > 3650) then raise exception 'мерзім қате' using errcode = '22023'; end if;
  if not exists (select 1 from public.ao_pages where course = p_course) then raise exception 'курс жоқ' using errcode = '22023'; end if;
  select * into u from public.ao_profiles where lower(email) = lower(btrim(p_email));
  if not found then raise exception 'пайдаланушы жоқ' using errcode = 'P0002'; end if;
  insert into public.ao_access_grants (user_id, course, source, expires_at, granted_by, reason)
  values (u.id, p_course, p_source, case when p_days is null then null else now() + make_interval(days => p_days) end, auth.uid(), left(coalesce(btrim(p_reason), ''), 300))
  returning * into r;
  perform public.ao_log('access.grant', u.email, jsonb_build_object('id', r.id, 'course', p_course, 'source', p_source, 'days', p_days));
  return r;
end $$;

-- Жеке доступты жабу (тек Super Admin): жазба өшпейді - тарих қалады
create or replace function public.ao_admin_revoke_access(p_id bigint, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare r public.ao_access_grants;
begin
  perform public.ao_require_admin();
  update public.ao_access_grants set status = 'revoked', revoked_at = now(),
         reason = left(btrim(reason || case when coalesce(btrim(p_reason), '') = '' then '' else ' · жабылды: ' || btrim(p_reason) end), 300)
   where id = p_id and status <> 'revoked' returning * into r;
  if not found then raise exception 'доступ жоқ не бұрын жабылған' using errcode = 'P0002'; end if;
  perform public.ao_log('access.revoke', (select email from public.ao_profiles where id = r.user_id), jsonb_build_object('id', r.id, 'course', r.course, 'reason', p_reason));
end $$;

-- Жеке доступтар тізімі (тек Super Admin), email бойынша сүзуге болады
create or replace function public.ao_admin_access_list(p_email text)
returns table (id bigint, email text, display_name text, course text, source text, status text, starts_at timestamptz,
               expires_at timestamptz, valid boolean, reason text, granted_by text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.ao_require_admin();
  return query
    select a.id, p.email, p.display_name, a.course, a.source, a.status, a.starts_at, a.expires_at, public.ao_access_valid(a), a.reason,
           (select g.email from public.ao_profiles g where g.id = a.granted_by), a.created_at
    from public.ao_access_grants a join public.ao_profiles p on p.id = a.user_id
    where coalesce(btrim(p_email), '') = '' or p.email ilike '%' || btrim(p_email) || '%'
    order by a.created_at desc limit 200;
end $$;

-- ======================================================================== Super Admin басқару орталығы (control.html)
-- Бәрі тек Super Admin-ге (ao_require_admin), әр өзгеріс аудит журналына жазылады.

-- Пайдаланушылар: email не аты бойынша іздеу, рөл және бұғат бойынша сүзу, беттеп (ең көбі 200)
create or replace function public.ao_admin_users(p_q text, p_role text, p_blocked boolean, p_limit integer, p_offset integer)
returns table (id uuid, email text, display_name text, role text, created_at timestamptz, blocked_at timestamptz, blocked_reason text,
               classes bigint, owned bigint, last_active timestamptz, total bigint)
language plpgsql stable security definer set search_path = public as $$
declare q text := coalesce(btrim(p_q), ''); lim integer := least(greatest(coalesce(p_limit, 50), 1), 200); off integer := greatest(coalesce(p_offset, 0), 0);
begin
  perform public.ao_require_admin();
  if p_role is not null and p_role not in ('admin', 'teacher', 'student') then raise exception 'рөл қате' using errcode = '22023'; end if;
  if length(q) > 120 then raise exception 'іздеу тым ұзын' using errcode = '22023'; end if;
  return query
    with f as (
      select p.* from public.ao_profiles p
      where (q = '' or strpos(lower(coalesce(p.email, '')), lower(q)) > 0 or strpos(lower(p.display_name), lower(q)) > 0)
        and (p_role is null or p.role = p_role)
        and (p_blocked is null or (p.blocked_at is not null) = p_blocked))
    select f.id, f.email, f.display_name, f.role, f.created_at, f.blocked_at, f.blocked_reason,
           (select count(*) from public.ao_members m where m.user_id = f.id),
           (select count(*) from public.ao_classes c where c.owner = f.id),
           (select g.updated_at from public.ao_progress g where g.user_id = f.id),
           count(*) over ()
    from f order by f.created_at desc, f.id limit lim offset off;
end $$;

-- Пайдаланушының барлық сессиясын өшіру (ішкі): жаңа токен алу мүмкін болмайды, бар токен ең көбі 1 сағатта бітеді
create or replace function public.ao_end_sessions(p_id uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from auth.refresh_tokens where user_id = p_id::text;
  delete from auth.sessions where user_id = p_id;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.ao_admin_end_sessions(p_id uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare r public.ao_profiles; n integer;
begin
  perform public.ao_require_admin();
  select * into r from public.ao_profiles where id = p_id;
  if not found then raise exception 'пайдаланушы жоқ' using errcode = 'P0002'; end if;
  n := public.ao_end_sessions(p_id);
  perform public.ao_log('user.sessions_end', r.email, jsonb_build_object('sessions', n));
  return n;
end $$;

-- Бұғаттау: Super Admin өзін де, басқа Super Admin-ді де бұғаттай алмайды
create or replace function public.ao_admin_block(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare r public.ao_profiles; why text := left(coalesce(btrim(p_reason), ''), 300); n integer;
begin
  perform public.ao_require_admin();
  if p_id = auth.uid() then raise exception 'өзіңізді бұғаттай алмайсыз' using errcode = '42501'; end if;
  select * into r from public.ao_profiles where id = p_id;
  if not found then raise exception 'пайдаланушы жоқ' using errcode = 'P0002'; end if;
  if r.role = 'admin' then raise exception 'Super Admin бұғатталмайды' using errcode = '42501'; end if;
  update public.ao_profiles set blocked_at = coalesce(blocked_at, now()), blocked_reason = why where id = p_id;
  update auth.users set banned_until = now() + interval '100 years' where id = p_id;
  n := public.ao_end_sessions(p_id);
  perform public.ao_log('user.block', r.email, jsonb_build_object('reason', why, 'sessions', n));
end $$;

create or replace function public.ao_admin_unblock(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r public.ao_profiles;
begin
  perform public.ao_require_admin();
  update public.ao_profiles set blocked_at = null, blocked_reason = '' where id = p_id and blocked_at is not null returning * into r;
  if not found then raise exception 'пайдаланушы жоқ не бұғатталмаған' using errcode = 'P0002'; end if;
  update auth.users set banned_until = null where id = p_id;
  perform public.ao_log('user.unblock', r.email, '{}'::jsonb);
end $$;

-- Аудит журналы: әрекет түрі (басы бойынша) және email/нысана бойынша сүзу, p_before - бұрынғы бетке (id-ден кіші)
create or replace function public.ao_admin_audit(p_action text, p_q text, p_before bigint, p_limit integer)
returns table (id bigint, at timestamptz, actor text, action text, target text, detail jsonb)
language plpgsql stable security definer set search_path = public as $$
declare q text := lower(coalesce(btrim(p_q), '')); act text := coalesce(btrim(p_action), '');
begin
  perform public.ao_require_admin();
  return query
    select a.id, a.at, (select p.email from public.ao_profiles p where p.id = a.actor), a.action, a.target, a.detail
    from public.ao_audit a
    where (act = '' or left(a.action, length(act)) = act)
      and (q = '' or strpos(lower(a.target), q) > 0 or exists (select 1 from public.ao_profiles p where p.id = a.actor and strpos(lower(coalesce(p.email, '')), q) > 0))
      and (p_before is null or a.id < p_before)
    order by a.id desc limit least(greatest(coalesce(p_limit, 100), 1), 200);
end $$;

-- Нақты аналитика: дерекқордағы сандар (жеке дерек жоқ)
create or replace function public.ao_admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.ao_require_admin();
  return jsonb_build_object(
    'users', (select count(*) from public.ao_profiles),
    'admins', (select count(*) from public.ao_profiles where role = 'admin'),
    'teachers', (select count(*) from public.ao_profiles where role = 'teacher'),
    'students', (select count(*) from public.ao_profiles where role = 'student'),
    'blocked', (select count(*) from public.ao_profiles where blocked_at is not null),
    'new7', (select count(*) from public.ao_profiles where created_at > now() - interval '7 days'),
    'new30', (select count(*) from public.ao_profiles where created_at > now() - interval '30 days'),
    'active7', (select count(*) from public.ao_progress where updated_at > now() - interval '7 days'),
    'active30', (select count(*) from public.ao_progress where updated_at > now() - interval '30 days'),
    'classes', (select count(*) from public.ao_classes where not archived),
    'archived', (select count(*) from public.ao_classes where archived),
    'members', (select count(*) from public.ao_members m join public.ao_classes c on c.id = m.class_id where not c.archived),
    'assignments', (select count(*) from public.ao_assignments),
    'access_valid', (select count(*) from public.ao_access_grants a where public.ao_access_valid(a)),
    'pages', (select count(*) from public.ao_pages),
    'at', now());
end $$;

-- Бірінші Super Admin: тек service_role, тек admin әлі жоқ кезде.
create or replace function public.ao_bootstrap_admin(p_email text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'тек service_role' using errcode = '42501';
  end if;
  if exists (select 1 from public.ao_profiles where role = 'admin') then
    raise exception 'admin бұрыннан бар' using errcode = '23505';
  end if;
  update public.ao_profiles set role = 'admin', must_change_password = true where lower(email) = lower(p_email);
  if not found then raise exception 'пайдаланушы жоқ' using errcode = 'P0002'; end if;
end $$;

-- ======================================================================== мұғалім тесттері (2026-12)
-- Мұғалім өз тестін құрады (ao_tests), класқа тапсырма ретінде береді (ao_assignments, kind = 'quiz', target = 't<id>'),
-- оқушы тестті тек функциялар арқылы тапсырады. Дұрыс жауаптар оқушыға ешқашан жіберілмейді, баға серверде қойылады,
-- уақыт шегі мен әрекет саны серверде тексеріледі. Сұрақ түрлері (questions - jsonb массив):
--   {"id":"q1","type":"one","q":"…","o":["A","B","C"],"a":1,"pts":1,"ex":"түсіндірме"}   - бір дұрыс нұсқа (индексі)
--   {"id":"q2","type":"many","q":"…","o":[…],"a":[0,2]}                                  - бірнеше дұрыс (бәрі дәл болса ғана ұпай)
--   {"id":"q3","type":"text","q":"…","a":["Астана","Astana"]}                            - қысқа жауап (бос орын, регистр есепке алынбайды)
--   {"id":"q4","type":"num","q":"…","a":{"v":3.14,"tol":0.01}}                           - сан (± tol)
-- Мұғалім кез келген жауапқа қолмен ұпай қоя алады (ao_quiz_override): ашық сұрақты қайта бағалау үшін.

-- jsonb-дан бүтін сан / сан қауіпсіз алу (қате болса null, ешқашан exception емес)
create or replace function public.ao_jint(p jsonb)
returns integer language plpgsql immutable as $$
begin
  if jsonb_typeof(p) = 'number' and p::text ~ '^[0-9]{1,6}$' then return p::text::integer; end if;
  return null;
end $$;

create or replace function public.ao_jnum(p jsonb)
returns numeric language plpgsql immutable as $$
declare t text;
begin
  if jsonb_typeof(p) = 'number' then
    t := p::text;
  elsif jsonb_typeof(p) = 'string' then
    t := replace(btrim(p #>> '{}'), ',', '.');
  else
    return null;
  end if;
  if t ~ '^-?[0-9]{1,15}([.][0-9]{1,12})?$' then return t::numeric; end if;
  return null;
end $$;

create or replace function public.ao_quiz_norm(p text)
returns text language sql immutable as $$
  select regexp_replace(regexp_replace(lower(btrim(coalesce(p, ''))), '\s+', ' ', 'g'), '[.!?;,]+$', '');
$$;

-- Сұрақтар массивін тексеру: қате болса - нөмірі мен себебі (22023)
create or replace function public.ao_test_check(p jsonb)
returns void language plpgsql immutable as $$
declare q jsonb; i integer := 0; ids text[] := '{}'; t text; n integer; e text;
begin
  if jsonb_typeof(p) is distinct from 'array' then raise exception 'сұрақтар массив болуы керек' using errcode = '22023'; end if;
  if jsonb_array_length(p) > 100 then raise exception 'тестте ең көбі 100 сұрақ' using errcode = '22023'; end if;
  if octet_length(p::text) > 300000 then raise exception 'тест тым үлкен (300 КБ-тан аспасын)' using errcode = '22023'; end if;
  for q in select x from jsonb_array_elements(p) x loop
    i := i + 1; e := null;
    if jsonb_typeof(q) <> 'object' then
      e := 'сұрақ нысан емес';
    elsif coalesce(q->>'id', '') !~ '^[a-z0-9]{1,12}$' or (q->>'id') = any(ids) then
      e := 'id қате не қайталанады';
    elsif coalesce(q->>'type', '') not in ('one', 'many', 'text', 'num') then
      e := 'түрі белгісіз';
    elsif jsonb_typeof(q->'q') is distinct from 'string' or length(btrim(q->>'q')) not between 1 and 2000 then
      e := 'сұрақ мәтіні бос не тым ұзын';
    elsif q ? 'pts' and coalesce(public.ao_jnum(q->'pts') not between 0.5 and 10 or jsonb_typeof(q->'pts') <> 'number', true) then
      e := 'ұпай 0.5-тен 10-ға дейін';
    elsif q ? 'ex' and (jsonb_typeof(q->'ex') is distinct from 'string' or length(q->>'ex') > 1000) then
      e := 'түсіндірме 1000 таңбадан аспасын';
    end if;
    if e is null then
      ids := ids || (q->>'id');
      t := q->>'type';
      if t in ('one', 'many') then
        if jsonb_typeof(q->'o') is distinct from 'array' or jsonb_array_length(q->'o') not between 2 and 8 then
          e := '2-8 нұсқа керек';
        elsif exists (select 1 from jsonb_array_elements(q->'o') o where jsonb_typeof(o) <> 'string' or length(btrim(o #>> '{}')) not between 1 and 300) then
          e := 'нұсқа бос не тым ұзын';
        else
          n := jsonb_array_length(q->'o');
          if t = 'one' then
            if coalesce(public.ao_jint(q->'a') >= n, true) then e := 'дұрыс нұсқа белгіленбеген'; end if;
          elsif jsonb_typeof(q->'a') is distinct from 'array' or jsonb_array_length(q->'a') < 1
                or exists (select 1 from jsonb_array_elements(q->'a') x where coalesce(public.ao_jint(x) >= n, true)) then
            e := 'дұрыс нұсқалар белгіленбеген';
          end if;
        end if;
      elsif t = 'text' then
        if jsonb_typeof(q->'a') is distinct from 'array' or jsonb_array_length(q->'a') not between 1 and 10
           or exists (select 1 from jsonb_array_elements(q->'a') x where jsonb_typeof(x) <> 'string' or length(btrim(x #>> '{}')) not between 1 and 200) then
          e := '1-10 дұрыс жауап мәтіні керек';
        end if;
      else
        if jsonb_typeof(q->'a') is distinct from 'object' or jsonb_typeof(q->'a'->'v') is distinct from 'number'
           or (q->'a' ? 'tol' and coalesce(jsonb_typeof(q->'a'->'tol') <> 'number' or public.ao_jnum(q->'a'->'tol') < 0, true)) then
          e := 'дұрыс сан көрсетілмеген';
        end if;
      end if;
    end if;
    if e is not null then raise exception '%-сұрақ: %', i, e using errcode = '22023'; end if;
  end loop;
end $$;

-- Бағалау: {score, max, detail: {qid: {ok, got, pts, manual}}}. manual - мұғалім қойған ұпай (0…pts).
create or replace function public.ao_quiz_grade(p_q jsonb, p_ans jsonb, p_manual jsonb)
returns jsonb language plpgsql immutable as $$
declare q jsonb; a jsonb; id text; pts numeric; got numeric; ok boolean; m numeric; v numeric;
        total numeric := 0; maxs numeric := 0; det jsonb := '{}';
begin
  for q in select x from jsonb_array_elements(coalesce(p_q, '[]')) x loop
    id := q->>'id';
    pts := coalesce(public.ao_jnum(q->'pts'), 1);
    a := coalesce(p_ans, '{}') -> id;
    ok := false;
    if a is not null then
      if q->>'type' = 'one' then
        ok := public.ao_jint(a) is not null and public.ao_jint(a) = public.ao_jint(q->'a');
      elsif q->>'type' = 'many' then
        if jsonb_typeof(a) = 'array' then
          ok := (select coalesce(array_agg(distinct public.ao_jint(x) order by public.ao_jint(x)), '{}')
                   from jsonb_array_elements(a) x where public.ao_jint(x) is not null)
              = (select array_agg(distinct public.ao_jint(x) order by public.ao_jint(x)) from jsonb_array_elements(q->'a') x);
        end if;
      elsif q->>'type' = 'text' then
        if jsonb_typeof(a) = 'string' and length(a #>> '{}') <= 500 then
          ok := exists (select 1 from jsonb_array_elements_text(q->'a') x where public.ao_quiz_norm(x) = public.ao_quiz_norm(a #>> '{}'));
        end if;
      elsif q->>'type' = 'num' then
        v := public.ao_jnum(a);
        ok := v is not null and abs(v - public.ao_jnum(q->'a'->'v')) <= coalesce(public.ao_jnum(q->'a'->'tol'), 0);
      end if;
    end if;
    got := case when ok then pts else 0 end;
    m := public.ao_jnum(coalesce(p_manual, '{}') -> id);
    if m is not null then got := least(greatest(m, 0), pts); end if;
    total := total + got;
    maxs := maxs + pts;
    det := det || jsonb_build_object(id, jsonb_build_object('ok', ok, 'got', got, 'pts', pts, 'manual', m is not null));
  end loop;
  return jsonb_build_object('score', round(total, 2), 'max', round(maxs, 2), 'detail', det);
end $$;

create table if not exists public.ao_tests (
  id          bigserial primary key,
  owner       uuid not null default auth.uid() references public.ao_profiles(id) on delete cascade,
  title       text not null check (length(btrim(title)) between 1 and 160),
  intro       text not null default '' check (length(intro) <= 2000),
  questions   jsonb not null default '[]'::jsonb,
  time_limit  integer check (time_limit between 1 and 300),          -- минут; null - шексіз
  attempts    integer not null default 1 check (attempts between 1 and 10),
  shuffle     boolean not null default true,                         -- сұрақ пен нұсқа ретін әр оқушыға араластыру
  reveal      text not null default 'after_close' check (reveal in ('none', 'score', 'after_submit', 'after_close')),
  pass_pct    integer not null default 70 check (pass_pct between 0 and 100),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists ao_tests_owner_idx on public.ao_tests(owner);

alter table public.ao_assignments add column if not exists opens_at timestamptz;   -- тест осы уақыттан бастап ашылады
alter table public.ao_assignments drop constraint if exists ao_assignments_window_check;
alter table public.ao_assignments add constraint ao_assignments_window_check check (opens_at is null or due_at is null or opens_at < due_at);

create table if not exists public.ao_attempts (
  id             bigserial primary key,
  assignment_id  bigint not null references public.ao_assignments(id) on delete cascade,
  test_id        bigint not null references public.ao_tests(id) on delete cascade,
  user_id        uuid not null references public.ao_profiles(id) on delete cascade,
  n              integer not null,
  started_at     timestamptz not null default now(),
  deadline       timestamptz,                        -- уақыт шегінен (started_at + time_limit); тапсырма мерзімі бөлек ескеріледі
  submitted_at   timestamptz,
  ord            jsonb not null default '[]'::jsonb, -- оқушыға көрсетілген рет: [{"id":"q1","o":[2,0,1]}, …]
  answers        jsonb not null default '{}'::jsonb check (octet_length(answers::text) <= 200000),
  score          numeric,
  max_score      numeric,
  detail         jsonb,
  manual         jsonb not null default '{}'::jsonb,
  unique (assignment_id, user_id, n)
);
create index if not exists ao_attempts_user_idx on public.ao_attempts(user_id);
create unique index if not exists ao_attempts_open_idx on public.ao_attempts(assignment_id, user_id) where submitted_at is null;

create table if not exists public.ao_attempt_extra (
  assignment_id  bigint not null references public.ao_assignments(id) on delete cascade,
  user_id        uuid not null references public.ao_profiles(id) on delete cascade,
  extra          integer not null check (extra between 1 and 5),
  primary key (assignment_id, user_id)
);

create table if not exists public.ao_notices (
  id          bigserial primary key,
  class_id    uuid not null references public.ao_classes(id) on delete cascade,
  body        text not null check (length(btrim(body)) between 1 and 2000),
  pinned      boolean not null default false,
  created_by  uuid references public.ao_profiles(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index if not exists ao_notices_class_idx on public.ao_notices(class_id);

alter table public.ao_tests enable row level security;
alter table public.ao_attempts enable row level security;
alter table public.ao_attempt_extra enable row level security;
alter table public.ao_notices enable row level security;
revoke all on public.ao_tests, public.ao_attempts, public.ao_attempt_extra, public.ao_notices from anon, authenticated;
grant select, insert, update, delete on public.ao_tests, public.ao_notices to authenticated;   -- RLS төменде
grant usage, select on sequence public.ao_tests_id_seq, public.ao_notices_id_seq to authenticated;
-- ao_attempts, ao_attempt_extra: тікелей құқық жоқ, тек ao_quiz_* функциялары

-- Тест: Super Admin - бәрі; мұғалім - тек өзінікі. Оқушыда саясат жоқ: дұрыс жауаптарды оқи алмайды.
drop policy if exists ao_tests_owner on public.ao_tests;
create policy ao_tests_owner on public.ao_tests for all
  using (public.ao_is_admin() or (public.ao_is_teacher() and owner = auth.uid()))
  with check (public.ao_is_admin() or (public.ao_is_teacher() and owner = auth.uid()));
drop policy if exists ao_notices_manage on public.ao_notices;
create policy ao_notices_manage on public.ao_notices for all using (public.ao_can_manage(class_id)) with check (public.ao_can_manage(class_id));
drop policy if exists ao_notices_member on public.ao_notices;
create policy ao_notices_member on public.ao_notices for select using (public.ao_is_member(class_id));

-- Тест сақталғанда: сұрақтарды тексеру; иесі мен жасалған уақыты өзгермейді; оқушылар бастаған тесттің сұрақтары құлыпталады
create or replace function public.ao_tests_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.ao_test_check(new.questions);
  new.title := btrim(new.title);
  if tg_op = 'UPDATE' then
    new.owner := old.owner;
    new.created_at := old.created_at;
    if new.questions is distinct from old.questions and exists (select 1 from public.ao_attempts where test_id = old.id) then
      raise exception 'тестті оқушылар бастаған: сұрақтарды өзгерту үшін көшірмесін жасаңыз' using errcode = '55000';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists ao_tests_guard on public.ao_tests;
create trigger ao_tests_guard before insert or update on public.ao_tests for each row execute function public.ao_tests_guard();

-- Тест өшсе, оны берген тапсырмалар да өшеді (нәтижелерімен)
create or replace function public.ao_tests_gone()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.ao_assignments where kind = 'quiz' and target = 't' || old.id;
  return old;
end $$;
drop trigger if exists ao_tests_gone on public.ao_tests;
create trigger ao_tests_gone after delete on public.ao_tests for each row execute function public.ao_tests_gone();

-- ---------- тест нұсқаларының тарихы (2026-12) ----------
-- Тест өзгертілген сайын (атауы, нұсқауы, сұрақтары не баптауы) ескі нұсқасы осында сақталады; тест өшсе де соңғы күйі қалады.
-- Мұғалім өз тестінің тарихын көреді және кез келген нұсқаны қалпына келтіреді (ao_test_restore). Әр тестке соңғы 30 нұсқа.
-- Өшірілген тестті қалпына келтіргенде тесттің өзі қайтады, бірақ оқушылардың нәтижелері қайтпайды (олар тапсырмамен бірге өшкен).
create table if not exists public.ao_test_versions (
  id          bigserial primary key,
  test_id     bigint not null,                    -- ao_tests.id; сыртқы кілт жоқ: тест өшсе де тарихы қалады
  owner       uuid not null references public.ao_profiles(id) on delete cascade,
  title       text not null,
  intro       text not null default '',
  questions   jsonb not null default '[]'::jsonb,
  time_limit  integer,
  attempts    integer not null default 1,
  shuffle     boolean not null default true,
  reveal      text not null default 'after_close',
  pass_pct    integer not null default 70,
  reason      text not null check (reason in ('edit', 'delete')),
  saved_at    timestamptz not null default now(),
  saved_by    uuid default auth.uid()
);
create index if not exists ao_test_versions_test_idx on public.ao_test_versions(test_id, saved_at desc);
create index if not exists ao_test_versions_owner_idx on public.ao_test_versions(owner, saved_at desc);
alter table public.ao_test_versions enable row level security;
revoke all on public.ao_test_versions from anon, authenticated;
grant select on public.ao_test_versions to authenticated;
drop policy if exists ao_test_versions_read on public.ao_test_versions;
create policy ao_test_versions_read on public.ao_test_versions for select
  using (public.ao_is_admin() or (public.ao_is_teacher() and owner = auth.uid()));

create or replace function public.ao_tests_history()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (old.title, old.intro, old.questions, old.time_limit, old.attempts, old.shuffle, old.reveal, old.pass_pct)
                     is not distinct from (new.title, new.intro, new.questions, new.time_limit, new.attempts, new.shuffle, new.reveal, new.pass_pct) then
    return new;
  end if;
  -- иесінің аккаунты өшіріліп жатыр (каскад): тарихы да өшеді, жазатын ештеңе жоқ
  if tg_op = 'DELETE' and not exists (select 1 from public.ao_profiles where id = old.owner) then return old; end if;
  insert into public.ao_test_versions (test_id, owner, title, intro, questions, time_limit, attempts, shuffle, reveal, pass_pct, reason)
  values (old.id, old.owner, old.title, old.intro, old.questions, old.time_limit, old.attempts, old.shuffle, old.reveal, old.pass_pct,
          case when tg_op = 'DELETE' then 'delete' else 'edit' end);
  delete from public.ao_test_versions v where v.test_id = old.id
     and v.id not in (select id from public.ao_test_versions where test_id = old.id order by saved_at desc, id desc limit 30);
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists ao_tests_history on public.ao_tests;
create trigger ao_tests_history after update or delete on public.ao_tests for each row execute function public.ao_tests_history();

-- Нұсқаны қалпына келтіру: тест бар болса - оның мазмұны сол нұсқаға қайтады (қазіргісі тарихқа түседі; оқушылар бастаған
-- тесттің сұрақтары бұрынғыдай құлыпталған), өшірілген болса - тест қайта жасалады (сол иесімен, жаңа id-мен). Тест id-ін қайтарады.
create or replace function public.ao_test_restore(p_version bigint)
returns bigint language plpgsql security definer set search_path = public as $$
declare v public.ao_test_versions; tid bigint;
begin
  select * into v from public.ao_test_versions where id = p_version;
  if not found or not (public.ao_is_admin() or (public.ao_is_teacher() and v.owner = auth.uid())) then
    raise exception 'нұсқа табылмады' using errcode = 'P0002';
  end if;
  perform public.ao_require_staff();
  if exists (select 1 from public.ao_tests where id = v.test_id) then
    update public.ao_tests set title = v.title, intro = v.intro, questions = v.questions, time_limit = v.time_limit, attempts = v.attempts,
      shuffle = v.shuffle, reveal = v.reveal, pass_pct = v.pass_pct where id = v.test_id
    returning id into tid;
  else
    insert into public.ao_tests (owner, title, intro, questions, time_limit, attempts, shuffle, reveal, pass_pct)
    values (v.owner, v.title, v.intro, v.questions, v.time_limit, v.attempts, v.shuffle, v.reveal, v.pass_pct)
    returning id into tid;
    -- өшірілген тесттің тарихы жаңа id-ге көшеді: келесі жолы да сол тізімде
    update public.ao_test_versions set test_id = tid where test_id = v.test_id;
  end if;
  return tid;
end $$;

-- Тестті класқа тек оның иесі (не Super Admin) бере алады, бос тестті беруге болмайды
create or replace function public.ao_assignments_quiz()
returns trigger language plpgsql security definer set search_path = public as $$
declare t public.ao_tests;
begin
  if new.kind = 'quiz' and new.target ~ '^t[0-9]{1,12}$' then
    select * into t from public.ao_tests where id = substr(new.target, 2)::bigint;
    if not found or not (public.ao_is_admin() or t.owner = auth.uid()) then
      raise exception 'тест табылмады' using errcode = '42501';
    end if;
    if jsonb_array_length(t.questions) = 0 then raise exception 'тестте сұрақ жоқ' using errcode = '22023'; end if;
  end if;
  return new;
end $$;
drop trigger if exists ao_assignments_quiz on public.ao_assignments;
create trigger ao_assignments_quiz before insert or update of kind, target on public.ao_assignments
  for each row execute function public.ao_assignments_quiz();

-- Әрекеттің нақты соңғы уақыты: уақыт шегі мен тапсырма мерзімінің ертерегі (null - шексіз)
create or replace function public.ao_quiz_end(p_deadline timestamptz, p_due timestamptz)
returns timestamptz language sql immutable as $$ select least(p_deadline, p_due); $$;

-- Уақыты өтіп (30 с жеңілдікпен) тапсырылмай қалған әрекеттерді сақталған жауаптармен жабу
create or replace function public.ao_quiz_finalize(p_assignment bigint, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r record; g jsonb;
begin
  for r in select at.id, at.answers, at.manual, t.questions,
                  public.ao_quiz_end(at.deadline, a.due_at) as ends
             from public.ao_attempts at
             join public.ao_assignments a on a.id = at.assignment_id
             join public.ao_tests t on t.id = at.test_id
            where at.assignment_id = p_assignment and (p_user is null or at.user_id = p_user)
              and at.submitted_at is null
              and public.ao_quiz_end(at.deadline, a.due_at) < now() - interval '30 seconds'
  loop
    g := public.ao_quiz_grade(r.questions, r.answers, r.manual);
    update public.ao_attempts set submitted_at = greatest(r.ends, started_at), score = (g->>'score')::numeric,
           max_score = (g->>'max')::numeric, detail = g->'detail'
     where id = r.id;
  end loop;
end $$;

-- Оқушы осы тестті тапсыра алатын тапсырма: мүше, kind = quiz
create or replace function public.ao_quiz_assignment(p_assignment bigint)
returns public.ao_assignments language plpgsql stable security definer set search_path = public as $$
declare a public.ao_assignments;
begin
  select * into a from public.ao_assignments where id = p_assignment and kind = 'quiz';
  if not found or not public.ao_is_member(a.class_id) then raise exception 'тапсырма табылмады' using errcode = 'P0002'; end if;
  return a;
end $$;

-- Пікір/нәтиже көрсетуге бола ма: reveal баптауы және мерзім
create or replace function public.ao_quiz_can_review(t public.ao_tests, a public.ao_assignments, p_used integer, p_allowed integer, p_open boolean)
returns boolean language sql stable as $$
  select case t.reveal
    when 'after_submit' then true
    when 'after_close' then (a.due_at is not null and now() >= a.due_at) or (a.due_at is null and p_used >= p_allowed and not p_open)
    else false end;
$$;

-- Оқушыға тест туралы: баптаулары, әрекеттері, бастай ала ма (сұрақтарсыз)
create or replace function public.ao_quiz_open(p_assignment bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.ao_assignments; t public.ao_tests; allowed integer; used integer; op record; why text; past jsonb; rev boolean;
begin
  a := public.ao_quiz_assignment(p_assignment);
  perform public.ao_quiz_finalize(a.id, auth.uid());
  select * into t from public.ao_tests where id = substr(a.target, 2)::bigint;
  allowed := t.attempts + coalesce((select extra from public.ao_attempt_extra where assignment_id = a.id and user_id = auth.uid()), 0);
  select count(*) into used from public.ao_attempts where assignment_id = a.id and user_id = auth.uid();
  select id, started_at, public.ao_quiz_end(deadline, a.due_at) as ends into op
    from public.ao_attempts where assignment_id = a.id and user_id = auth.uid() and submitted_at is null;
  rev := public.ao_quiz_can_review(t, a, used, allowed, op.id is not null);
  why := case when op.id is not null then null
              when a.opens_at is not null and now() < a.opens_at then 'not_open'
              when a.due_at is not null and now() >= a.due_at then 'closed'
              when used >= allowed then 'no_attempts' end;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'n', x.n, 'started_at', x.started_at, 'submitted_at', x.submitted_at,
           'score', case when t.reveal = 'none' then null else x.score end,
           'max', case when t.reveal = 'none' then null else x.max_score end) order by x.n), '[]')
    into past from public.ao_attempts x where x.assignment_id = a.id and x.user_id = auth.uid() and x.submitted_at is not null;
  return jsonb_build_object('id', a.id, 'title', a.title, 'test_title', t.title, 'intro', t.intro,
    'count', jsonb_array_length(t.questions),
    'max', (select coalesce(sum(coalesce(public.ao_jnum(q->'pts'), 1)), 0) from jsonb_array_elements(t.questions) q),
    'time_limit', t.time_limit, 'attempts', allowed, 'used', used, 'opens_at', a.opens_at, 'due_at', a.due_at,
    'reveal', t.reveal, 'pass', t.pass_pct, 'open_attempt', op.id, 'open_ends', op.ends,
    'can_start', why is null, 'why', why, 'past', past, 'review', rev, 'now', now());
end $$;

-- Оқушыға сұрақтар (жауапсыз): ашық әрекетті жалғастырады не жаңасын бастайды
create or replace function public.ao_quiz_start(p_assignment bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.ao_assignments; t public.ao_tests; allowed integer; used integer; at public.ao_attempts; v_ord jsonb; qs jsonb;
begin
  a := public.ao_quiz_assignment(p_assignment);
  perform public.ao_quiz_finalize(a.id, auth.uid());
  select * into t from public.ao_tests where id = substr(a.target, 2)::bigint;
  select * into at from public.ao_attempts where assignment_id = a.id and user_id = auth.uid() and submitted_at is null;
  if not found then
    perform public.ao_require_live();   -- жаңа әрекет тоқтайды, басталғаны жалғасады
    if a.opens_at is not null and now() < a.opens_at then raise exception 'тест әлі ашылмаған' using errcode = '55000'; end if;
    if a.due_at is not null and now() >= a.due_at then raise exception 'тест мерзімі өтіп кеткен' using errcode = '55000'; end if;
    allowed := t.attempts + coalesce((select extra from public.ao_attempt_extra where assignment_id = a.id and user_id = auth.uid()), 0);
    select count(*) into used from public.ao_attempts where assignment_id = a.id and user_id = auth.uid();
    if used >= allowed then raise exception 'әрекет саны бітті' using errcode = '55000'; end if;
    select jsonb_agg(jsonb_build_object('id', q->>'id', 'o',
             coalesce((select jsonb_agg(i - 1 order by case when t.shuffle then random() else i end)
                         from generate_series(1, coalesce(jsonb_array_length(q->'o'), 0)) i), '[]'::jsonb))
             order by case when t.shuffle then random() else k end)
      into v_ord from jsonb_array_elements(t.questions) with ordinality as e(q, k);
    insert into public.ao_attempts (assignment_id, test_id, user_id, n, deadline, ord)
    values (a.id, t.id, auth.uid(),
            (select coalesce(max(n), 0) + 1 from public.ao_attempts where assignment_id = a.id and user_id = auth.uid()),
            case when t.time_limit is not null then now() + make_interval(mins => t.time_limit) end, v_ord)
    returning * into at;
  end if;
  select jsonb_agg(jsonb_build_object('id', q->>'id', 'type', q->>'type', 'q', q->>'q',
           'pts', coalesce(public.ao_jnum(q->'pts'), 1),
           'o', (select coalesce(jsonb_agg(jsonb_build_object('i', public.ao_jint(i), 't', q->'o'->public.ao_jint(i)) order by j), '[]'::jsonb)
                   from jsonb_array_elements(o->'o') with ordinality as z(i, j)))
           order by k)
    into qs
    from jsonb_array_elements(at.ord) with ordinality as e(o, k)
    join jsonb_array_elements(t.questions) q on q->>'id' = o->>'id';
  return jsonb_build_object('attempt', at.id, 'n', at.n, 'title', a.title, 'started_at', at.started_at,
    'ends', public.ao_quiz_end(at.deadline, a.due_at), 'questions', coalesce(qs, '[]'), 'answers', at.answers, 'now', now());
end $$;

-- Өз ашық әрекеті (уақыты бітпеген): иесі мен тапсырмасы
create or replace function public.ao_quiz_mine(p_attempt bigint)
returns public.ao_attempts language plpgsql security definer set search_path = public as $$
declare at public.ao_attempts;
begin
  select * into at from public.ao_attempts where id = p_attempt and user_id = auth.uid();
  if not found or public.ao_blocked() then raise exception 'әрекет табылмады' using errcode = 'P0002'; end if;
  return at;
end $$;

create or replace function public.ao_quiz_save(p_attempt bigint, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare at public.ao_attempts; ends timestamptz;
begin
  at := public.ao_quiz_mine(p_attempt);
  if at.submitted_at is not null then raise exception 'тест тапсырылған' using errcode = '55000'; end if;
  select public.ao_quiz_end(at.deadline, a.due_at) into ends from public.ao_assignments a where a.id = at.assignment_id;
  if ends is not null and now() > ends + interval '30 seconds' then
    perform public.ao_quiz_finalize(at.assignment_id, auth.uid());
    raise exception 'уақыт бітті' using errcode = '55000';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'object' then raise exception 'жауаптар нысан болуы керек' using errcode = '22023'; end if;
  update public.ao_attempts set answers = p_answers where id = at.id;
  return jsonb_build_object('saved', now(), 'ends', ends);
end $$;

-- Тапсырған әрекеттің нәтижесі оқушыға (reveal баптауы бойынша)
create or replace function public.ao_quiz_outcome(p_attempt bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare at public.ao_attempts; a public.ao_assignments; t public.ao_tests; allowed integer; used integer; show boolean;
begin
  select * into at from public.ao_attempts where id = p_attempt;
  select * into a from public.ao_assignments where id = at.assignment_id;
  select * into t from public.ao_tests where id = at.test_id;
  allowed := t.attempts + coalesce((select extra from public.ao_attempt_extra where assignment_id = a.id and user_id = at.user_id), 0);
  select count(*) into used from public.ao_attempts where assignment_id = a.id and user_id = at.user_id;
  show := t.reveal <> 'none';
  return jsonb_build_object('attempt', at.id, 'assignment', a.id, 'submitted_at', at.submitted_at,
    'score', case when show then at.score end, 'max', case when show then at.max_score end,
    'pct', case when show and at.max_score > 0 then round(100 * at.score / at.max_score) end,
    'pass', case when show and at.max_score > 0 then 100 * at.score / at.max_score >= t.pass_pct end,
    'left', greatest(allowed - used, 0),
    'review', public.ao_quiz_can_review(t, a, used, allowed, false));
end $$;

-- Тапсыру: қайталап шақыруға болады; уақыт өтсе - соңғы сақталған жауаптар бағаланады
create or replace function public.ao_quiz_submit(p_attempt bigint, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare at public.ao_attempts; ends timestamptz; ans jsonb; g jsonb;
begin
  at := public.ao_quiz_mine(p_attempt);
  if at.submitted_at is null then
    select public.ao_quiz_end(at.deadline, a.due_at) into ends from public.ao_assignments a where a.id = at.assignment_id;
    ans := at.answers;
    if (ends is null or now() <= ends + interval '30 seconds') and jsonb_typeof(p_answers) = 'object'
       and octet_length(p_answers::text) <= 200000 then
      ans := p_answers;
    end if;
    g := public.ao_quiz_grade((select questions from public.ao_tests where id = at.test_id), ans, at.manual);
    update public.ao_attempts set answers = ans,
           submitted_at = case when ends is not null and now() > ends then greatest(ends, started_at) else now() end,
           score = (g->>'score')::numeric, max_score = (g->>'max')::numeric, detail = g->'detail'
     where id = at.id and submitted_at is null;
  end if;
  return public.ao_quiz_outcome(at.id);
end $$;

-- Талдау: сұрақтар, оқушы жауабы, дұрыс жауап, түсіндірме. Оқушыға - reveal рұқсат етсе; мұғалімге - әрқашан.
create or replace function public.ao_quiz_review(p_attempt bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare at public.ao_attempts; a public.ao_assignments; t public.ao_tests; allowed integer; used integer;
begin
  select * into at from public.ao_attempts where id = p_attempt;
  if not found then raise exception 'әрекет табылмады' using errcode = 'P0002'; end if;
  select * into a from public.ao_assignments where id = at.assignment_id;
  select * into t from public.ao_tests where id = at.test_id;
  if not public.ao_can_manage(a.class_id) then
    if at.user_id <> auth.uid() or public.ao_blocked() then raise exception 'әрекет табылмады' using errcode = 'P0002'; end if;
    allowed := t.attempts + coalesce((select extra from public.ao_attempt_extra where assignment_id = a.id and user_id = at.user_id), 0);
    select count(*) into used from public.ao_attempts where assignment_id = a.id and user_id = at.user_id;
    if at.submitted_at is null or not public.ao_quiz_can_review(t, a, used, allowed, false) then
      raise exception 'талдау әлі ашылмаған' using errcode = '42501';
    end if;
  end if;
  return jsonb_build_object('attempt', at.id, 'title', a.title, 'score', at.score, 'max', at.max_score, 'pass', t.pass_pct,
    'submitted_at', at.submitted_at, 'questions', t.questions, 'answers', at.answers, 'detail', at.detail);
end $$;

-- Оқушының барлық тест тапсырмалары бойынша қысқаша күйі (кабинеттегі тізім үшін)
create or replace function public.ao_my_quiz_results()
returns table (assignment_id bigint, opens_at timestamptz, used integer, allowed integer, submitted boolean,
               in_progress boolean, best_pct numeric, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.id, a.opens_at,
         (select count(*)::integer from public.ao_attempts x where x.assignment_id = a.id and x.user_id = auth.uid()),
         t.attempts + coalesce((select e.extra from public.ao_attempt_extra e where e.assignment_id = a.id and e.user_id = auth.uid()), 0),
         exists (select 1 from public.ao_attempts x where x.assignment_id = a.id and x.user_id = auth.uid() and x.submitted_at is not null),
         exists (select 1 from public.ao_attempts x where x.assignment_id = a.id and x.user_id = auth.uid() and x.submitted_at is null
                   and coalesce(public.ao_quiz_end(x.deadline, a.due_at) > now(), true)),
         case when t.reveal <> 'none' then
           (select max(round(100 * x.score / x.max_score)) from public.ao_attempts x
             where x.assignment_id = a.id and x.user_id = auth.uid() and x.submitted_at is not null and x.max_score > 0) end,
         (select max(x.submitted_at) from public.ao_attempts x where x.assignment_id = a.id and x.user_id = auth.uid())
  from public.ao_assignments a
  join public.ao_tests t on t.id = substr(a.target, 2)::bigint
  where a.kind = 'quiz' and public.ao_is_member(a.class_id);
$$;

-- Мұғалім: класс бойынша тест журналы (тапсырма × оқушы)
create or replace function public.ao_quiz_class(p_class uuid)
returns table (assignment_id bigint, user_id uuid, attempts integer, best numeric, max numeric, last_at timestamptz, in_progress boolean)
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  perform public.ao_require_manage(p_class);
  for r in select id from public.ao_assignments where class_id = p_class and kind = 'quiz' loop
    perform public.ao_quiz_finalize(r.id, null);
  end loop;
  return query
    select x.assignment_id, x.user_id, count(*)::integer, max(x.score), max(x.max_score), max(x.submitted_at),
           bool_or(x.submitted_at is null)
    from public.ao_attempts x join public.ao_assignments a on a.id = x.assignment_id
    where a.class_id = p_class
    group by x.assignment_id, x.user_id;
end $$;

-- Мұғалім: бір тапсырманың толық нәтижесі (тест жауаптарымен, әр мүшенің әрекеттері)
create or replace function public.ao_quiz_results(p_assignment bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.ao_assignments; t public.ao_tests;
begin
  select * into a from public.ao_assignments where id = p_assignment and kind = 'quiz';
  if not found then raise exception 'тапсырма табылмады' using errcode = 'P0002'; end if;
  perform public.ao_require_manage(a.class_id);
  perform public.ao_quiz_finalize(a.id, null);
  select * into t from public.ao_tests where id = substr(a.target, 2)::bigint;
  return jsonb_build_object(
    'assignment', jsonb_build_object('id', a.id, 'title', a.title, 'opens_at', a.opens_at, 'due_at', a.due_at, 'class_id', a.class_id),
    'test', jsonb_build_object('id', t.id, 'title', t.title, 'questions', t.questions, 'attempts', t.attempts,
                               'time_limit', t.time_limit, 'reveal', t.reveal, 'pass', t.pass_pct),
    'members', coalesce((select jsonb_agg(jsonb_build_object('user_id', p.id, 'email', p.email, 'display_name', p.display_name,
        'extra', coalesce((select extra from public.ao_attempt_extra e where e.assignment_id = a.id and e.user_id = p.id), 0),
        'attempts', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'n', x.n, 'started_at', x.started_at,
              'submitted_at', x.submitted_at, 'ends', public.ao_quiz_end(x.deadline, a.due_at), 'score', x.score,
              'max', x.max_score, 'answers', x.answers, 'detail', x.detail, 'manual', x.manual) order by x.n)
            from public.ao_attempts x where x.assignment_id = a.id and x.user_id = p.id), '[]'::jsonb))
        order by p.display_name, p.email)
      from public.ao_members m join public.ao_profiles p on p.id = m.user_id where m.class_id = a.class_id), '[]'::jsonb),
    'now', now());
end $$;

-- Мұғалім: оқушыға қосымша әрекет (0 - алып тастау)
create or replace function public.ao_quiz_extra(p_assignment bigint, p_user uuid, p_extra integer)
returns void language plpgsql security definer set search_path = public as $$
declare a public.ao_assignments;
begin
  select * into a from public.ao_assignments where id = p_assignment and kind = 'quiz';
  if not found then raise exception 'тапсырма табылмады' using errcode = 'P0002'; end if;
  perform public.ao_require_manage(a.class_id);
  if not exists (select 1 from public.ao_members where class_id = a.class_id and user_id = p_user) then
    raise exception 'оқушы бұл класта жоқ' using errcode = 'P0002';
  end if;
  if p_extra is null or p_extra not between 0 and 5 then raise exception 'қосымша әрекет 0-5' using errcode = '22023'; end if;
  if p_extra = 0 then
    delete from public.ao_attempt_extra where assignment_id = a.id and user_id = p_user;
  else
    insert into public.ao_attempt_extra (assignment_id, user_id, extra) values (a.id, p_user, p_extra)
    on conflict (assignment_id, user_id) do update set extra = excluded.extra;
  end if;
end $$;

-- Мұғалім: бір сұраққа қолмен ұпай (null - автоматты бағаға қайтару); жаңа нәтижені қайтарады
create or replace function public.ao_quiz_override(p_attempt bigint, p_qid text, p_pts numeric)
returns jsonb language plpgsql security definer set search_path = public as $$
declare at public.ao_attempts; a public.ao_assignments; qs jsonb; m jsonb; g jsonb;
begin
  select * into at from public.ao_attempts where id = p_attempt;
  if not found then raise exception 'әрекет табылмады' using errcode = 'P0002'; end if;
  select * into a from public.ao_assignments where id = at.assignment_id;
  perform public.ao_require_manage(a.class_id);
  if at.submitted_at is null then raise exception 'әрекет әлі тапсырылмаған' using errcode = '55000'; end if;
  select questions into qs from public.ao_tests where id = at.test_id;
  if not exists (select 1 from jsonb_array_elements(qs) q where q->>'id' = p_qid) then
    raise exception 'сұрақ табылмады' using errcode = 'P0002';
  end if;
  if p_pts is not null and (p_pts < 0 or p_pts > 10) then raise exception 'ұпай 0-10' using errcode = '22023'; end if;
  m := case when p_pts is null then at.manual - p_qid else at.manual || jsonb_build_object(p_qid, p_pts) end;
  g := public.ao_quiz_grade(qs, at.answers, m);
  update public.ao_attempts set manual = m, score = (g->>'score')::numeric, max_score = (g->>'max')::numeric, detail = g->'detail'
   where id = at.id;
  return jsonb_build_object('score', g->'score', 'max', g->'max', 'detail', g->'detail');
end $$;

-- Мұғалім: әрекетті өшіру (техникалық ақау болса, оқушы қайта тапсырсын)
create or replace function public.ao_quiz_reset(p_attempt bigint)
returns void language plpgsql security definer set search_path = public as $$
declare at public.ao_attempts;
begin
  select * into at from public.ao_attempts where id = p_attempt;
  if not found then raise exception 'әрекет табылмады' using errcode = 'P0002'; end if;
  perform public.ao_require_manage((select class_id from public.ao_assignments where id = at.assignment_id));
  delete from public.ao_attempts where id = at.id;
end $$;

-- Оқушының хабарландырулары: мүшесі болып тұрған кластардан, бекітілгені бірінші
create or replace function public.ao_my_notices()
returns table (id bigint, class_id uuid, class_title text, body text, pinned boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select n.id, n.class_id, c.title, n.body, n.pinned, n.created_at
  from public.ao_notices n join public.ao_classes c on c.id = n.class_id
  where public.ao_is_member(n.class_id)
  order by n.pinned desc, n.created_at desc limit 50;
$$;

-- ======================================================================== техникалық жұмыс режимі және резервтік көшірме (2026-12)
-- Super Admin басқару орталығынан (control.html, «Платформа» бөлімі):
--   * техникалық жұмыс режимін қосады: платформа беттерінің жоғарғы жағында хабар шығады, ал жаңа әрекеттер (класқа қосылу,
--     жаңа класс ашу, тестті жаңадан бастау) уақытша тоқтайды. Басталған тест сақталады және тапсырылады: жауаптар жоғалмайды.
--     Super Admin-ге шектеу жоқ (тексеру үшін). Мерзімі (until) өтсе, режим өзі өшеді.
--   * резервтік көшірмені JSON файл ретінде жүктейді: кластар, мүшелер, ашылған мазмұн, тапсырмалар, жеке доступ, тест банкі,
--     әрекеттер, хабарландырулар, прогресс, профильдер (құпиясөзсіз: олар Supabase Auth-та, тек хэш) және аудиттің соңғы бөлігі.
--     Supabase-тің тегін жоспарында автоматты резервтік көшірме жоқ; бұл - қолмен, кез келген сәтте алынатын көшірме.
-- Екеуі де аудит журналына жазылады.
create table if not exists public.ao_settings (
  id                boolean primary key default true check (id),     -- бір ғана жол
  maintenance       boolean not null default false,
  maintenance_msg   text not null default '' check (length(maintenance_msg) <= 300),
  maintenance_until timestamptz,
  updated_at        timestamptz not null default now(),
  updated_by        uuid references public.ao_profiles(id) on delete set null
);
insert into public.ao_settings (id) values (true) on conflict (id) do nothing;
alter table public.ao_settings enable row level security;
revoke all on public.ao_settings from anon, authenticated;

-- Режим қазір қосулы ма (мерзімі өтсе - жоқ)
create or replace function public.ao_maintenance_on()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select maintenance and (maintenance_until is null or maintenance_until > now()) from public.ao_settings where id), false);
$$;

-- Жаңа әрекет алдында: режим қосулы болса және шақырушы Super Admin болмаса - тоқтату (55000, түсінікті мәтінмен)
create or replace function public.ao_require_live()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if public.ao_maintenance_on() and not public.ao_is_admin() then
    raise exception 'Платформада техникалық жұмыс жүріп жатыр: бұл әрекет уақытша тоқтатылды' using errcode = '55000';
  end if;
end $$;

-- Жария күй (кіру бетіне дейін де оқылады): тек режим, хабар және мерзім
create or replace function public.ao_site_status()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('maintenance', public.ao_maintenance_on(),
    'message', case when public.ao_maintenance_on() then s.maintenance_msg else '' end,
    'until', case when public.ao_maintenance_on() then s.maintenance_until end)
  from public.ao_settings s where s.id;
$$;

create or replace function public.ao_admin_site()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.ao_require_admin();
  select jsonb_build_object('maintenance', s.maintenance, 'active', public.ao_maintenance_on(), 'message', s.maintenance_msg,
    'until', s.maintenance_until, 'updated_at', s.updated_at, 'updated_by', (select email from public.ao_profiles where id = s.updated_by))
    into r from public.ao_settings s where s.id;
  return r;
end $$;

create or replace function public.ao_admin_set_maintenance(p_on boolean, p_message text, p_until timestamptz)
returns jsonb language plpgsql security definer set search_path = public as $$
declare msg text := left(btrim(coalesce(p_message, '')), 300);
begin
  perform public.ao_require_admin();
  if p_on is null then raise exception 'режим көрсетілмеген' using errcode = '22023'; end if;
  if p_on and p_until is not null and p_until <= now() then raise exception 'аяқталу уақыты өтіп кеткен' using errcode = '22023'; end if;
  update public.ao_settings set maintenance = p_on, maintenance_msg = case when p_on then msg else '' end,
    maintenance_until = case when p_on then p_until end, updated_at = now(), updated_by = auth.uid() where id;
  perform public.ao_log('site.maintenance', case when p_on then 'on' else 'off' end,
    jsonb_strip_nulls(jsonb_build_object('message', nullif(msg, ''), 'until', p_until)));
  return public.ao_admin_site();
end $$;

-- Резервтік көшірме: бір JSON. Кестелер толық, аудиттің соңғы 5000 жазбасы.
create or replace function public.ao_admin_export()
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.ao_require_admin();
  select jsonb_build_object(
    'format', 'ao17-backup', 'version', 1, 'exported_at', now(),
    'tables', jsonb_build_object(
      'ao_profiles',      (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from public.ao_profiles x),
      'ao_classes',       (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from public.ao_classes x),
      'ao_members',       (select coalesce(jsonb_agg(to_jsonb(x) order by x.joined_at), '[]') from public.ao_members x),
      'ao_grants',        (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.ao_grants x),
      'ao_assignments',   (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.ao_assignments x),
      'ao_access_grants', (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.ao_access_grants x),
      'ao_tests',         (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.ao_tests x),
      'ao_attempts',      (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.ao_attempts x),
      'ao_attempt_extra', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.ao_attempt_extra x),
      'ao_notices',       (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.ao_notices x),
      'ao_progress',      (select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at), '[]') from public.ao_progress x),
      'ao_settings',      (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.ao_settings x),
      'ao_audit',         (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from (select * from public.ao_audit order by id desc limit 5000) x)))
    into r;
  r := r || jsonb_build_object('counts', (select jsonb_object_agg(k, jsonb_array_length(v)) from jsonb_each(r->'tables') as e(k, v)));
  perform public.ao_log('site.export', '', r->'counts');
  return r;
end $$;

-- ======================================================================== функция құқықтары
-- Әдепкіде Postgres функцияны PUBLIC-қа ашады: ao_* функцияларының бәрінен алып, тек керегін қайта береміз.
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'ao\_%' loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;

grant execute on function public.ao_is_admin(), public.ao_is_teacher(), public.ao_can_manage(uuid), public.ao_is_member(uuid), public.ao_can_view(text), public.ao_join(text),
  public.ao_my_classes(), public.ao_my_access(), public.ao_my_assignments(), public.ao_my_access_grants(), public.ao_password_changed(),
  public.ao_has_access(text), public.ao_admin_grant_access(text, text, text, integer, text), public.ao_admin_revoke_access(bigint, text),
  public.ao_admin_access_list(text),
  public.ao_admin_class_create(text), public.ao_admin_regen_codes(uuid), public.ao_admin_overview(),
  public.ao_admin_members(uuid), public.ao_admin_set_role(text, text), public.ao_admin_teachers(),
  public.ao_blocked(), public.ao_mfa_ok(), public.ao_admin_users(text, text, boolean, integer, integer), public.ao_admin_block(uuid, text), public.ao_admin_unblock(uuid),
  public.ao_admin_end_sessions(uuid), public.ao_admin_audit(text, text, bigint, integer), public.ao_admin_stats(),
  public.ao_quiz_open(bigint), public.ao_quiz_start(bigint), public.ao_quiz_save(bigint, jsonb), public.ao_quiz_submit(bigint, jsonb),
  public.ao_quiz_review(bigint), public.ao_my_quiz_results(), public.ao_my_notices(),
  public.ao_quiz_class(uuid), public.ao_quiz_results(bigint), public.ao_quiz_extra(bigint, uuid, integer),
  public.ao_quiz_override(bigint, text, numeric), public.ao_quiz_reset(bigint), public.ao_test_restore(bigint),
  public.ao_admin_site(), public.ao_admin_set_maintenance(boolean, text, timestamptz), public.ao_admin_export() to authenticated;
-- Техникалық жұмыс туралы хабар кіру бетінде де (кірмей тұрып) көрінуі керек
grant execute on function public.ao_site_status() to anon, authenticated;
-- ao_grant_active, ao_access_valid, ao_class_allows, ao_log, ao_end_sessions, ao_rand_*, ao_require_*,
-- ao_quiz_finalize/assignment/mine/outcome/grade, ao_test_check, ao_j*, ao_maintenance_on, ao_require_live: тек ішкі (SECURITY DEFINER функциялар иесінің құқығымен шақырады)
grant execute on function public.ao_bootstrap_admin(text) to service_role;
