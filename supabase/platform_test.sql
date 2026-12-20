-- © 2026 AO17 командасы. All Rights Reserved.
-- AO17 платформасының қауіпсіздік тесттері. Жергілікті таза Postgres-те жүреді:
--   psql -v ON_ERROR_STOP=1 -f supabase/platform_test_stub.sql -f supabase/platform.sql -f supabase/platform_test.sql
-- Кез келген сәтсіздік - exception. Пайдаланушы JWT-сі request.jwt.claims GUC арқылы имитацияланады (Supabase-тегідей).

-- ---------- дерек дайындау (service рөлімен) ----------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'mustafa_admin@admin.ao17.local'),
  ('00000000-0000-0000-0000-000000000001', 'aru@example.com'),
  ('00000000-0000-0000-0000-000000000002', 'bek@example.com'),
  ('00000000-0000-0000-0000-000000000003', 'hacker@example.com');

insert into public.ao_pages (path, course, kind, title, sort) values
  ('python/lectures/week-0.html', 'python', 'lecture', 'Python 0', 0),
  ('python/lectures/week-1.html', 'python', 'lecture', 'Python 1', 1),
  ('sql/lectures/week-0.html', 'sql', 'lecture', 'SQL 0', 0);
insert into public.ao_asset_refs (asset, page) values
  ('assets/data/quiz.js', '*'), ('assets/data/sql-db.js', 'sql/lectures/week-0.html'),
  ('assets/data/py-extra.js', 'course:python'), ('assets/data/sql-extra.js', 'course:sql');

-- service_role: бірінші admin
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
set role service_role;
select public.ao_bootstrap_admin('mustafa_admin@admin.ao17.local');
do $$ begin
  begin perform public.ao_bootstrap_admin('aru@example.com'); raise exception 'FAIL: екінші admin жасалды';
  exception when sqlstate '23505' then null; end;
end $$;
reset role;

create or replace function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, false);
$$;

-- ---------- 1) anon/студент admin функцияларын шақыра алмайды ----------
set role anon;
do $$ begin
  begin perform public.ao_admin_class_create('x'); raise exception 'FAIL: anon класс ашты';
  exception when insufficient_privilege then null; end;
  begin perform public.ao_can_view('python/lectures/week-0.html'); raise exception 'FAIL: anon can_view шақырды';
  exception when insufficient_privilege then null; end;
  begin perform count(*) from public.ao_classes; raise exception 'FAIL: anon classes оқыды';
  exception when insufficient_privilege then null; end;
  perform count(*) from public.ao_pages;   -- каталог жария
end $$;
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  begin perform public.ao_admin_class_create('Хак'); raise exception 'FAIL: студент класс ашты';
  exception when sqlstate '42501' then null; end;
  begin insert into public.ao_classes (title, join_code, invite_token) values ('Хак', 'ABCDEFGH', repeat('a', 32));
        raise exception 'FAIL: студент classes-қа жазды';
  exception when insufficient_privilege then null; end;
  begin update public.ao_profiles set role = 'admin' where id = auth.uid(); raise exception 'FAIL: студент рөлін өзгертті';
  exception when insufficient_privilege then null; end;
  if public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: класссыз студент бетті көрді'; end if;
  if (select count(*) from public.ao_classes) <> 0 then raise exception 'FAIL: студент кластарды көрді'; end if;
end $$;
reset role;

-- ---------- 2) admin: класс, курс ашу ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
create temp table t_class as select * from public.ao_admin_class_create('Python 2026');
reset role;
grant select on t_class to authenticated;
set role authenticated;
insert into public.ao_grants (class_id, scope, target) select id, 'course', 'python' from t_class;
do $$ begin
  if not public.ao_can_view('sql/lectures/week-0.html') then raise exception 'FAIL: admin бәрін көрмеді'; end if;
  if (select count(*) from public.ao_admin_overview()) <> 1 then raise exception 'FAIL: overview'; end if;
end $$;
reset role;

-- ---------- 3) студент кодпен қосылады ----------
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ declare code text := (select join_code from t_class); begin
  begin perform public.ao_join('WRONGCOD'); raise exception 'FAIL: қате код өтті';
  exception when sqlstate 'P0002' then null; end;
  perform public.ao_join(lower(code));
  if not public.ao_can_view('python/lectures/week-1.html') then raise exception 'FAIL: ашық курс көрінбеді'; end if;
  if public.ao_can_view('sql/lectures/week-0.html') then raise exception 'FAIL: ашылмаған курс көрінді'; end if;
  if not public.ao_can_view('assets/data/quiz.js') then raise exception 'FAIL: * дерек файлы көрінбеді'; end if;
  if public.ao_can_view('assets/data/sql-db.js') then raise exception 'FAIL: SQL дерегі көрінді'; end if;
  if not public.ao_can_view('assets/data/py-extra.js') then raise exception 'FAIL: course:python дерегі көрінбеді'; end if;
  if public.ao_can_view('assets/data/sql-extra.js') then raise exception 'FAIL: course:sql дерегі көрінді'; end if;
  if public.ao_can_view('assets/data/unknown.js') then raise exception 'FAIL: тіркелмеген файл көрінді'; end if;
  if public.ao_can_view('python/../sql/lectures/week-0.html') then raise exception 'FAIL: жол айла'; end if;
  if (select count(*) from public.ao_my_access()) <> 2 then raise exception 'FAIL: my_access саны'; end if;
  if (select count(*) from public.ao_members) <> 1 then raise exception 'FAIL: студент басқа мүшелерді көрді'; end if;
  insert into public.ao_progress (user_id, snapshot, summary) values (auth.uid(), '{"d":{}}', '{"lectures":2,"exam":80}');
  begin insert into public.ao_progress (user_id, snapshot) values ('00000000-0000-0000-0000-000000000002', '{}');
        raise exception 'FAIL: басқаның прогресін жазды';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- инвайт токенімен екінші студент
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
set role authenticated;
do $$ begin
  perform public.ao_join((select invite_token from t_class));
  if (select count(*) from public.ao_progress) <> 0 then raise exception 'FAIL: басқаның прогресі көрінді'; end if;
end $$;
reset role;

-- ---------- 4) admin: бетті жабу, мерзім, прогресс, шығару ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
insert into public.ao_grants (class_id, scope, target, open) select id, 'page', 'python/lectures/week-1.html', false from t_class;
do $$ begin
  if (select count(*) from public.ao_admin_members((select id from t_class))) <> 2 then raise exception 'FAIL: мүшелер саны'; end if;
  if (select summary->>'exam' from public.ao_admin_members((select id from t_class)) where email = 'aru@example.com') <> '80' then
    raise exception 'FAIL: admin прогресті көрмеді'; end if;
end $$;
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if public.ao_can_view('python/lectures/week-1.html') then raise exception 'FAIL: жабылған бет көрінді'; end if;
  if not public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: курстың қалғаны жабылды'; end if;
end $$;
reset role;

-- мерзім: курсты болашақта ашу
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
update public.ao_grants set opens_at = now() + interval '1 day' where scope = 'course';
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: әлі ашылмаған курс көрінді'; end if;
  if public.ao_can_view('assets/data/quiz.js') then raise exception 'FAIL: белсенді грантсыз * дерек көрінді'; end if;
end $$;
reset role;

-- курсты қайта ашып, студентті шығару
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
update public.ao_grants set opens_at = null where scope = 'course';
delete from public.ao_members where user_id = '00000000-0000-0000-0000-000000000001';
update public.ao_classes set join_open = false;
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: шығарылған студент көрді'; end if;
  begin perform public.ao_join((select join_code from t_class)); raise exception 'FAIL: жабық класқа қосылды';
  exception when sqlstate '42501' then null; end;
end $$;
reset role;

-- екінші студент әлі көреді; класс мұрағатталса - жоқ
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
set role authenticated;
do $$ begin
  if not public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: қалған студент көрмеді'; end if;
end $$;
reset role;
update public.ao_classes set archived = true;
set role authenticated;
do $$ begin
  if public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: мұрағат класы ашық'; end if;
end $$;
reset role;

-- ---------- 5) кодтарды жаңарту ескі кодты өшіреді ----------
update public.ao_classes set archived = false, join_open = true;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ declare old text := (select join_code from t_class); n public.ao_classes; begin
  n := public.ao_admin_regen_codes((select id from t_class));
  if n.join_code = old then raise exception 'FAIL: код жаңармады'; end if;
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  begin perform public.ao_join((select join_code from t_class)); raise exception 'FAIL: ескі код жұмыс істеді';
  exception when sqlstate 'P0002' then null; end;
end $$;
reset role;

-- ---------- мұғалім рөлі: тек Super Admin тағайындайды; мұғалім тек өз класын басқарады ----------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b1', 't1@example.com'),
  ('00000000-0000-0000-0000-0000000000b2', 't2@example.com');

-- оқушы мұғалім тағайындай алмайды, мұғалім функцияларын шақыра алмайды
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  begin perform public.ao_admin_set_role('t1@example.com', 'teacher'); raise exception 'FAIL: оқушы мұғалім тағайындады';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_teachers(); raise exception 'FAIL: оқушы мұғалімдер тізімін көрді';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_overview(); raise exception 'FAIL: оқушы кластар тізімін көрді';
  exception when sqlstate '42501' then null; end;
  if public.ao_is_teacher() then raise exception 'FAIL: оқушы мұғалім болып шықты'; end if;
end $$;
reset role;

-- Super Admin тағайындайды; admin рөлін бере де, ала да алмайды
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ declare r jsonb; begin
  r := public.ao_admin_set_role(' T1@Example.com ', 'teacher');
  if r->>'role' <> 'teacher' then raise exception 'FAIL: мұғалім рөлі берілмеді'; end if;
  perform public.ao_admin_set_role('t2@example.com', 'teacher');
  begin perform public.ao_admin_set_role('t1@example.com', 'admin'); raise exception 'FAIL: admin рөлі берілді';
  exception when sqlstate '22023' then null; end;
  begin perform public.ao_admin_set_role('mustafa_admin@admin.ao17.local', 'student'); raise exception 'FAIL: admin рөлі алынды';
  exception when sqlstate 'P0002' then null; end;
  begin perform public.ao_admin_set_role('nobody@example.com', 'teacher'); raise exception 'FAIL: жоқ пайдаланушы';
  exception when sqlstate 'P0002' then null; end;
  if (select count(*) from public.ao_admin_teachers()) <> 2 then raise exception 'FAIL: мұғалімдер тізімі'; end if;
end $$;
reset role;

-- мұғалім класс ашады; тек өз класын көреді және басқарады; рөлін өзгерте алмайды; жабық мазмұнның бәрін көреді
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
set role authenticated;
create temp table t1_class as select * from public.ao_admin_class_create('7А информатика');
do $$ begin
  if (select owner from t1_class) is distinct from auth.uid() then raise exception 'FAIL: класс иесі мұғалім емес'; end if;
  begin perform public.ao_admin_set_role('t1@example.com', 'student'); raise exception 'FAIL: мұғалім рөл өзгертті';
  exception when sqlstate '42501' then null; end;
  begin update public.ao_profiles set role = 'admin' where id = auth.uid(); raise exception 'FAIL: мұғалім өзін admin етті';
  exception when insufficient_privilege then null; end;
  if (select count(*) from public.ao_admin_overview()) <> 1 then raise exception 'FAIL: мұғалім бөтен класты көрді (overview)'; end if;
  if (select count(*) from public.ao_classes) <> 1 then raise exception 'FAIL: мұғалім бөтен класты көрді (RLS)'; end if;
  if not public.ao_can_view('sql/lectures/week-0.html') then raise exception 'FAIL: мұғалім жабық мазмұнды көрмеді'; end if;
  insert into public.ao_grants (class_id, scope, target) select id, 'course', 'sql' from t1_class;
  begin insert into public.ao_grants (class_id, scope, target) select id, 'course', 'sql' from t_class;
        raise exception 'FAIL: мұғалім бөтен класқа мазмұн ашты';
  exception when insufficient_privilege then null; end;
  begin perform public.ao_admin_members((select id from t_class)); raise exception 'FAIL: мұғалім бөтен класс мүшелерін көрді';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_regen_codes((select id from t_class)); raise exception 'FAIL: мұғалім бөтен класс кодын өзгертті';
  exception when sqlstate '42501' then null; end;
  update public.ao_classes set title = '7А информатика 2026' where id = (select id from t1_class);
  if (select title from public.ao_classes where id = (select id from t1_class)) <> '7А информатика 2026' then raise exception 'FAIL: мұғалім өз класын өзгерте алмады'; end if;
  begin update public.ao_classes set owner = '00000000-0000-0000-0000-0000000000b2' where id = (select id from t1_class);
        raise exception 'FAIL: мұғалім класты басқаға берді';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- оқушылар: біреуі мұғалімнің класына қосылады, екіншісі - жоқ; екеуінің де прогресі бар
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
set role authenticated;
do $$ begin perform public.ao_join((select join_code from t1_class)); end $$;
insert into public.ao_progress (user_id, snapshot, summary)
values (auth.uid(), '{"v":1,"d":{"ao17cs:exam":{"p1":{"best":80,"last":80,"first":40,"runs":2}}}}', '{}')
on conflict (user_id) do update set snapshot = excluded.snapshot;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
insert into public.ao_progress (user_id, snapshot, summary) values (auth.uid(), '{"v":1,"d":{}}', '{}')
on conflict (user_id) do update set snapshot = excluded.snapshot;
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
set role authenticated;
do $$ begin
  if (select count(*) from public.ao_admin_members((select id from t1_class))) <> 1 then raise exception 'FAIL: мұғалім өз оқушысын көрмеді'; end if;
  if (select snapshot->'d'->'ao17cs:exam'->'p1'->>'first' from public.ao_admin_members((select id from t1_class))) is distinct from '40' then
    raise exception 'FAIL: мұғалім оқушының сынақ нәтижесін көрмеді'; end if;
  if not exists (select 1 from public.ao_progress where user_id = '00000000-0000-0000-0000-000000000002') then raise exception 'FAIL: мұғалім өз оқушысының прогресін көрмеді (RLS)'; end if;
  if exists (select 1 from public.ao_progress where user_id = '00000000-0000-0000-0000-000000000001') then raise exception 'FAIL: мұғалім бөтен оқушының прогресін көрді'; end if;
  if (select count(*) from public.ao_members) <> 1 then raise exception 'FAIL: мұғалім бөтен класс мүшелерін көрді (RLS)'; end if;
end $$;
reset role;

-- екінші мұғалім бірінші мұғалімнің класына, оқушысына, мазмұнына қол жеткізе алмайды
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
set role authenticated;
do $$ begin
  if (select count(*) from public.ao_admin_overview()) <> 0 then raise exception 'FAIL: 2-мұғалім бөтен класты көрді'; end if;
  begin perform public.ao_admin_members((select id from t1_class)); raise exception 'FAIL: 2-мұғалім бөтен класс мүшелерін көрді';
  exception when sqlstate '42501' then null; end;
  if exists (select 1 from public.ao_progress where user_id = '00000000-0000-0000-0000-000000000002') then raise exception 'FAIL: 2-мұғалім бөтен оқушының прогресін көрді'; end if;
  if (select count(*) from public.ao_grants) <> 0 then raise exception 'FAIL: 2-мұғалім бөтен класс мазмұнын көрді'; end if;
  delete from public.ao_members where class_id = (select id from t1_class);     -- RLS: ештеңе өшірілмейді
  update public.ao_classes set title = 'Хак' where id = (select id from t1_class);   -- RLS: ештеңе өзгермейді
end $$;
reset role;

-- Super Admin мұғалімнің класын көреді; бөтен мұғалім ештеңе өзгерте алмағанын тексереміз; мұғалімдікті алады
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  if not exists (select 1 from public.ao_admin_overview() o where o.id = (select id from t1_class)) then raise exception 'FAIL: admin мұғалім класын көрмеді'; end if;
  if (select count(*) from public.ao_admin_members((select id from t1_class))) <> 1 then raise exception 'FAIL: 2-мұғалім мүшені өшірді'; end if;
  if (select title from public.ao_classes where id = (select id from t1_class)) <> '7А информатика 2026' then raise exception 'FAIL: 2-мұғалім класты өзгертті'; end if;
  perform public.ao_admin_set_role('t1@example.com', 'student');
end $$;
reset role;

-- мұғалімдігі алынған адам класын басқара алмайды және жабық мазмұнды көрмейді
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
set role authenticated;
do $$ begin
  begin perform public.ao_admin_members((select id from t1_class)); raise exception 'FAIL: мұғалімдігі алынған адам класты басқарды';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_class_create('Тағы бір'); raise exception 'FAIL: мұғалімдігі алынған адам класс ашты';
  exception when sqlstate '42501' then null; end;
  if public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: мұғалімдігі алынған адам жабық мазмұнды көрді'; end if;
  if (select count(*) from public.ao_classes) <> 0 then raise exception 'FAIL: мұғалімдігі алынған адам класты көрді'; end if;
end $$;
reset role;

-- ---------- тапсырмалар: мұғалім өз класына береді; мүше көреді; бөтен адам көрмейді, жаза алмайды ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin perform public.ao_admin_set_role('t2@example.com', 'teacher'); end $$;   -- 2-мұғалім әлі мұғалім
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
set role authenticated;
create temp table t2_class as select * from public.ao_admin_class_create('9Б информатика');
insert into public.ao_assignments (class_id, kind, target, title, due_at)
  select id, 'test', 'w1', '1-апта сынағы', now() + interval '7 days' from t2_class;
insert into public.ao_assignments (class_id, kind, target, title)
  select id, 'lesson', 'ao17-foundation.m01.l02', 'Терістеу, конъюнкция, дизъюнкция' from t2_class;
do $$ begin
  if (select created_by from public.ao_assignments where target = 'w1') is distinct from auth.uid() then raise exception 'FAIL: тапсырма авторы жазылмады'; end if;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'test', 'w13', 'жоқ апта' from t2_class;
        raise exception 'FAIL: жарамсыз сынақ режимі қабылданды';
  exception when check_violation then null; end;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'lesson', '../../etc/passwd', 'x' from t2_class;
        raise exception 'FAIL: жарамсыз сабақ нысанасы қабылданды';
  exception when check_violation then null; end;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'test', 'w1', 'қайта' from t2_class;
        raise exception 'FAIL: бір тапсырма екі рет берілді';
  exception when unique_violation then null; end;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'test', 'w2', 'бөтен класс' from t1_class;
        raise exception 'FAIL: мұғалім бөтен класқа тапсырма берді';
  exception when insufficient_privilege then null; end;
end $$;
-- академия сабағы (2026-12, kind 'acad'): нысанасы «академия/сабақ» (assets/js/ao-catalog.js); басқа пішін қабылданбайды
do $$
declare bad text[] := array['../x', 'career', 'Career/c01', 'career/c01/x', 'career/', '/c01', 'a b/c01', 'career/c01;drop',
                            'ao17-foundation.m01.l02', 'career/' || repeat('a', 49), repeat('a', 33) || '/c01'];
        t text;
begin
  insert into public.ao_assignments (class_id, kind, target, title) select id, 'acad', 'career/c03', 'Жоба идеясы (Мансап академиясы)' from t2_class;
  insert into public.ao_assignments (class_id, kind, target, title, due_at)
    select id, 'acad', 'security/sec-1-caesar', 'Цезарь шифры (Киберқауіпсіздік академиясы)', now() + interval '3 days' from t2_class;
  if (select count(*) from public.ao_assignments where kind = 'acad') <> 2 then raise exception 'FAIL: академия сабағы тапсырма болып берілмеді'; end if;
  foreach t in array bad loop
    begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'acad', t, 'x' from t2_class;
          raise exception 'FAIL: жарамсыз академия нысанасы қабылданды: %', t;
    exception when check_violation then null; end;
  end loop;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'lesson', 'career/c03', 'x' from t2_class;
        raise exception 'FAIL: академия нысанасы AO17 CS сабағы ретінде қабылданды';
  exception when check_violation then null; end;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'quiz', 'w1', 'x' from t2_class;
        raise exception 'FAIL: белгісіз тапсырма түрі қабылданды';
  exception when check_violation then null; end;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'acad', 'career/c03', 'қайта' from t2_class;
        raise exception 'FAIL: академия сабағы екі рет берілді';
  exception when unique_violation then null; end;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'acad', 'career/c04', 'бөтен класс' from t1_class;
        raise exception 'FAIL: мұғалім бөтен класқа академия сабағын берді';
  exception when insufficient_privilege then null; end;
  -- бүкіл академия курс ретінде (admin.html, assets/js/ao-acad.js: plan): бір сұраныспен көп сабақ, бұрын берілгені өткізіледі
  -- (PostgREST: Prefer: resolution=ignore-duplicates -> on conflict do nothing)
  insert into public.ao_assignments (class_id, kind, target, title, due_at)
    select (select id from t2_class), 'acad', x.tg, 'курс', now() + interval '7 days'
    from unnest(array['career/c03', 'career/c04', 'career/c05']) as x(tg)
    on conflict (class_id, kind, target) do nothing;
  if (select count(*) from public.ao_assignments where kind = 'acad') <> 4 then raise exception 'FAIL: курс бір сұраныспен берілмеді'; end if;
  if (select title from public.ao_assignments where target = 'career/c03') <> 'Жоба идеясы (Мансап академиясы)' then
    raise exception 'FAIL: бұрын берілген сабақ курс берілгенде қайта жазылды';
  end if;
  begin insert into public.ao_assignments (class_id, kind, target, title)
          select (select id from t1_class), 'acad', x.tg, 'бөтен' from unnest(array['career/c06', 'career/c07']) as x(tg)
          on conflict (class_id, kind, target) do nothing;
        raise exception 'FAIL: мұғалім бөтен класқа курс берді';
  exception when insufficient_privilege then null; end;
  delete from public.ao_assignments where kind = 'acad';
  if exists (select 1 from public.ao_assignments where kind = 'acad') then raise exception 'FAIL: мұғалім академия тапсырмасын өшіре алмады'; end if;
end $$;
reset role;

-- оқушы (класс мүшесі) тапсырмаларды көреді, бірақ өзгерте алмайды
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin perform public.ao_join((select join_code from t2_class)); end $$;
do $$ begin
  if (select count(*) from public.ao_my_assignments()) <> 2 then raise exception 'FAIL: оқушы өз тапсырмаларын көрмеді'; end if;
  if (select class_title from public.ao_my_assignments() limit 1) <> '9Б информатика' then raise exception 'FAIL: класс атауы жоқ'; end if;
  if (select target from public.ao_my_assignments() limit 1) <> 'w1' then raise exception 'FAIL: мерзімі бар тапсырма бірінші емес'; end if;
  if (select count(*) from public.ao_assignments) <> 2 then raise exception 'FAIL: оқушы өз класының тапсырмаларын RLS арқылы көрмеді'; end if;
  update public.ao_assignments set title = 'Хак';
  delete from public.ao_assignments;
  begin insert into public.ao_assignments (class_id, kind, target, title) select id, 'test', 'w3', 'өзіне' from t2_class;
        raise exception 'FAIL: оқушы тапсырма берді';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- басқа оқушы (мүше емес) және басқа класс мұғалімі көрмейді
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if (select count(*) from public.ao_my_assignments()) <> 0 then raise exception 'FAIL: мүше емес оқушы тапсырманы көрді'; end if;
  if (select count(*) from public.ao_assignments) <> 0 then raise exception 'FAIL: мүше емес оқушы тапсырманы RLS арқылы көрді'; end if;
end $$;
reset role;

-- мұғалім тексереді: оқушы ештеңе өзгерте алмаған; класс мұрағатталса - оқушыға тапсырма көрінбейді
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
set role authenticated;
do $$ begin
  if (select count(*) from public.ao_assignments) <> 2 then raise exception 'FAIL: оқушы тапсырманы өшірді'; end if;
  if exists (select 1 from public.ao_assignments where title = 'Хак') then raise exception 'FAIL: оқушы тапсырманы өзгертті'; end if;
  update public.ao_classes set archived = true where id = (select id from t2_class);
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  if (select count(*) from public.ao_my_assignments()) <> 0 then raise exception 'FAIL: мұрағаттағы класс тапсырмасы көрінді'; end if;
  if (select count(*) from public.ao_assignments) <> 0 then raise exception 'FAIL: мұрағаттағы класс тапсырмасы RLS арқылы көрінді'; end if;
end $$;
reset role;

-- ---------- жеке доступ: тек Super Admin ашады/жабады; курс бойынша; мерзімі мен жабылуы; екі негіз; аудит ----------
-- оқушы да, мұғалім де доступ аша алмайды; оқушы кестеге тікелей жаза алмайды
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  begin perform public.ao_admin_grant_access('hacker@example.com', 'sql', 'manual', 30, 'өзіме'); raise exception 'FAIL: оқушы өзіне доступ ашты';
  exception when sqlstate '42501' then null; end;
  begin insert into public.ao_access_grants (user_id, course, source) values (auth.uid(), 'sql', 'manual'); raise exception 'FAIL: оқушы кестеге жазды';
  exception when insufficient_privilege then null; end;
  begin perform count(*) from public.ao_audit where true; exception when insufficient_privilege then null; end;
  if public.ao_can_view('sql/lectures/week-0.html') then raise exception 'FAIL: доступсыз sql көрінді'; end if;
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
set role authenticated;
do $$ begin
  begin perform public.ao_admin_grant_access('hacker@example.com', 'sql', 'manual', 30, ''); raise exception 'FAIL: мұғалім доступ ашты';
  exception when sqlstate '42501' then null; end;
end $$;
reset role;

-- Super Admin: сатып алу (30 күн) және сынақ (7 күн); жарамсыз мәндер қабылданбайды
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
create temp table t_ag as select * from public.ao_admin_grant_access('Hacker@Example.com ', 'sql', 'purchase', 30, 'Kaspi аударым №1');
do $$ begin
  perform public.ao_admin_grant_access('hacker@example.com', 'sql', 'trial', 7, 'сынақ');
  begin perform public.ao_admin_grant_access('hacker@example.com', 'sql', 'gift', 30, ''); raise exception 'FAIL: жарамсыз негіз';
  exception when sqlstate '22023' then null; end;
  begin perform public.ao_admin_grant_access('hacker@example.com', 'nosuch', 'manual', 30, ''); raise exception 'FAIL: жоқ курс';
  exception when sqlstate '22023' then null; end;
  begin perform public.ao_admin_grant_access('hacker@example.com', 'sql', 'manual', 0, ''); raise exception 'FAIL: 0 күн';
  exception when sqlstate '22023' then null; end;
  begin perform public.ao_admin_grant_access('nobody@example.com', 'sql', 'manual', 30, ''); raise exception 'FAIL: жоқ пайдаланушы';
  exception when sqlstate 'P0002' then null; end;
  if (select count(*) from public.ao_admin_access_list('hacker')) <> 2 then raise exception 'FAIL: доступ тізімі'; end if;
  if (select granted_by from public.ao_admin_access_list('hacker') limit 1) <> 'mustafa_admin@admin.ao17.local' then raise exception 'FAIL: кім ашқаны жоқ'; end if;
end $$;
reset role;
grant select on t_ag to authenticated;

-- оқушы: тек sql курсы ашылды, python - жоқ; өз доступын көреді
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  if not public.ao_can_view('sql/lectures/week-0.html') then raise exception 'FAIL: жеке доступ sql-ді ашпады'; end if;
  if public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: жеке доступ бөтен курсты ашты'; end if;
  if not public.ao_can_view('assets/data/sql-db.js') then raise exception 'FAIL: ашық беттің дерек файлы жабық'; end if;
  if (select count(*) from public.ao_my_access_grants()) <> 2 then raise exception 'FAIL: оқушы өз доступын көрмеді'; end if;
  if (select count(*) from public.ao_access_grants) <> 2 then raise exception 'FAIL: оқушы өз доступын RLS арқылы көрмеді'; end if;
  if exists (select 1 from public.ao_my_access() where course = 'python') then raise exception 'FAIL: python ашық тізімде'; end if;
end $$;
reset role;
-- басқа оқушы бөтен доступты көрмейді
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if (select count(*) from public.ao_access_grants) <> 0 then raise exception 'FAIL: бөтен оқушының доступы көрінді'; end if;
end $$;
reset role;

-- сатып алу жабылды - сынақ әлі ашық; сынақ мерзімі бітсе - жабық
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  perform public.ao_admin_revoke_access((select id from t_ag), 'төлем қайтарылды');
  begin perform public.ao_admin_revoke_access((select id from t_ag), ''); raise exception 'FAIL: екі рет жабылды';
  exception when sqlstate 'P0002' then null; end;
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  if not public.ao_can_view('sql/lectures/week-0.html') then raise exception 'FAIL: бір негіз жабылғанда екіншісі де жабылды'; end if;
end $$;
reset role;
update public.ao_access_grants set starts_at = now() - interval '10 days', expires_at = now() - interval '1 day' where source = 'trial';
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  if public.ao_can_view('sql/lectures/week-0.html') then raise exception 'FAIL: мерзімі біткен доступ ашық'; end if;
  if exists (select 1 from public.ao_my_access_grants() where valid) then raise exception 'FAIL: жарамсыз доступ жарамды болып көрінді'; end if;
end $$;
reset role;

-- аудит: доступ ашу, жабу және рөл өзгерту жазылды; оны тек Super Admin оқиды
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  if (select count(*) from public.ao_audit where action = 'access.grant') <> 2 then raise exception 'FAIL: ашу журналға жазылмады'; end if;
  if (select count(*) from public.ao_audit where action = 'access.revoke' and target = 'hacker@example.com') <> 1 then raise exception 'FAIL: жабу журналға жазылмады'; end if;
  if not exists (select 1 from public.ao_audit where action = 'role.set') then raise exception 'FAIL: рөл өзгерту журналға жазылмады'; end if;
  if (select actor from public.ao_audit where action = 'access.revoke') is distinct from auth.uid() then raise exception 'FAIL: журналда кім жоқ'; end if;
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  if (select count(*) from public.ao_audit) <> 0 then raise exception 'FAIL: оқушы аудит журналын көрді'; end if;
  begin insert into public.ao_audit (action) values ('hack'); raise exception 'FAIL: оқушы журналға жазды';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------- Super Admin басқару орталығы: бұғаттау, сессиялар, пайдаланушылар, аудит, аналитика ----------
insert into auth.sessions (user_id) values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
insert into auth.refresh_tokens (user_id, token) values ('00000000-0000-0000-0000-000000000001', 'r1'), ('00000000-0000-0000-0000-000000000002', 'r2');
-- оқушы мен мұғалім басқару функцияларын шақыра алмайды
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  begin perform public.ao_admin_block('00000000-0000-0000-0000-000000000001', 'x'); raise exception 'FAIL: оқушы бұғаттады';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_users(null, null, null, 10, 0); raise exception 'FAIL: оқушы пайдаланушылар тізімін көрді';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_stats(); raise exception 'FAIL: оқушы аналитиканы көрді';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_audit(null, null, null, 10); raise exception 'FAIL: оқушы аудитті көрді';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_end_sessions('00000000-0000-0000-0000-000000000001'); raise exception 'FAIL: оқушы сессия өшірді';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_end_sessions('00000000-0000-0000-0000-000000000001'); raise exception 'FAIL: ішкі функция ашық';
  exception when insufficient_privilege then null; end;
  begin update public.ao_profiles set blocked_at = null where id = auth.uid(); raise exception 'FAIL: оқушы бұғатын өзі алды';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- бұғаттауға дейін Ару класс беттерін көреді
update public.ao_classes set archived = false, join_open = true where id = (select id from t_class);
insert into public.ao_members (class_id, user_id) select id, '00000000-0000-0000-0000-000000000001' from t_class on conflict do nothing;
insert into public.ao_grants (class_id, scope, target) select id, 'course', 'python' from t_class
  where not exists (select 1 from public.ao_grants g where g.class_id = t_class.id and g.scope = 'course' and g.target = 'python' and public.ao_grant_active(g));
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if not public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: бұғатқа дейін бет көрінбеді'; end if;
  if public.ao_blocked() then raise exception 'FAIL: бұғатталмаған бұғатталған болып тұр'; end if;
end $$;
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ declare st jsonb; n integer; begin
  begin perform public.ao_admin_block('00000000-0000-0000-0000-00000000000a', 'x'); raise exception 'FAIL: admin өзін бұғаттады';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_block('00000000-0000-0000-0000-0000000000ff', 'x'); raise exception 'FAIL: жоқ пайдаланушы бұғатталды';
  exception when sqlstate 'P0002' then null; end;
  perform public.ao_admin_block('00000000-0000-0000-0000-000000000001', 'спам');
  if (select count(*) from public.ao_admin_users(null, null, true, 50, 0)) <> 1 then raise exception 'FAIL: бұғатталғандар сүзгісі'; end if;
  if (select blocked_reason from public.ao_admin_users('aru@', null, null, 50, 0)) <> 'спам' then raise exception 'FAIL: іздеу не себебі'; end if;
  if (select count(*) from public.ao_admin_users(null, 'admin', null, 50, 0)) <> 1 then raise exception 'FAIL: рөл сүзгісі'; end if;
  if (select total from public.ao_admin_users(null, null, null, 1, 0) limit 1) <> (select count(*) from public.ao_profiles) then raise exception 'FAIL: барлығы саны'; end if;
  if (select count(*) from public.ao_admin_users(null, null, null, 1, 0)) <> 1 then raise exception 'FAIL: шектеу'; end if;
  begin perform public.ao_admin_users(null, 'root', null, 10, 0); raise exception 'FAIL: жарамсыз рөл';
  exception when sqlstate '22023' then null; end;
  st := public.ao_admin_stats();
  if (st->>'blocked')::int <> 1 or (st->>'admins')::int <> 1 or (st->>'users')::int <> (select count(*) from public.ao_profiles) then raise exception 'FAIL: аналитика %', st; end if;
  if not exists (select 1 from public.ao_admin_audit('user.', null, null, 50) where action = 'user.block' and target = 'aru@example.com' and actor = 'mustafa_admin@admin.ao17.local') then
    raise exception 'FAIL: бұғаттау аудитте жоқ'; end if;
  if exists (select 1 from public.ao_admin_audit('access.', null, null, 50) where action not like 'access.%') then raise exception 'FAIL: аудит сүзгісі'; end if;
  n := public.ao_admin_end_sessions('00000000-0000-0000-0000-000000000002');
  if n <> 1 then raise exception 'FAIL: сессия саны %', n; end if;
end $$;
reset role;
do $$ begin
  if (select banned_until from auth.users where id = '00000000-0000-0000-0000-000000000001') < now() + interval '50 years' then raise exception 'FAIL: auth бұғаты қойылмады'; end if;
  if exists (select 1 from auth.sessions where user_id in ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002')) then raise exception 'FAIL: сессиялар өшпеді'; end if;
  if exists (select 1 from auth.refresh_tokens where user_id in ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002')) then raise exception 'FAIL: refresh токендер өшпеді'; end if;
end $$;

-- бұғатталған Ару әлі жарамды токенмен келсе де: бет, класс, тапсырма, прогресс жазу жабық
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if not public.ao_blocked() then raise exception 'FAIL: ao_blocked'; end if;
  if public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: бұғатталған бетті көрді'; end if;
  if public.ao_can_view('assets/data/quiz.js') then raise exception 'FAIL: бұғатталған деректі көрді'; end if;
  if public.ao_is_member((select id from t_class)) then raise exception 'FAIL: бұғатталған мүше болып тұр'; end if;
  if exists (select 1 from public.ao_my_access()) then raise exception 'FAIL: бұғатталғанға мазмұн ашық'; end if;
  begin perform public.ao_join((select join_code from t_class)); raise exception 'FAIL: бұғатталған класқа қосылды';
  exception when sqlstate '42501' then null; end;
  begin insert into public.ao_progress (user_id, snapshot) values (auth.uid(), '{}') on conflict (user_id) do update set snapshot = excluded.snapshot;
        raise exception 'FAIL: бұғатталған прогресс жазды';
  exception when insufficient_privilege then null; end;
  if (select blocked_reason from public.ao_profiles where id = auth.uid()) <> 'спам' then raise exception 'FAIL: өз бұғатының себебін көрмеді'; end if;
end $$;
reset role;

-- бұғатталған мұғалім рөлінің құқығын жоғалтады
update public.ao_profiles set role = 'teacher' where id = '00000000-0000-0000-0000-000000000002';
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
select public.ao_admin_block('00000000-0000-0000-0000-000000000002', '');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
set role authenticated;
do $$ begin
  if public.ao_is_teacher() then raise exception 'FAIL: бұғатталған мұғалім мұғалім болып қалды'; end if;
  begin perform public.ao_admin_class_create('Бұғатталған'); raise exception 'FAIL: бұғатталған мұғалім класс ашты';
  exception when sqlstate '42501' then null; end;
end $$;
reset role;

-- бұғатты алу: бәрі қалпына келеді, журналға жазылады
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  perform public.ao_admin_unblock('00000000-0000-0000-0000-000000000001');
  perform public.ao_admin_unblock('00000000-0000-0000-0000-000000000002');
  begin perform public.ao_admin_unblock('00000000-0000-0000-0000-000000000001'); raise exception 'FAIL: екі рет бұғат алынды';
  exception when sqlstate 'P0002' then null; end;
  if (select count(*) from public.ao_admin_audit('user.unblock', null, null, 50)) <> 2 then raise exception 'FAIL: бұғат алу аудитте жоқ'; end if;
end $$;
reset role;
update public.ao_profiles set role = 'student' where id = '00000000-0000-0000-0000-000000000002';
do $$ begin
  if (select banned_until from auth.users where id = '00000000-0000-0000-0000-000000000001') is not null then raise exception 'FAIL: auth бұғаты алынбады'; end if;
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if not public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: бұғат алынған соң бет ашылмады'; end if;
end $$;
reset role;


-- ---------- Super Admin екі факторлы кіру (MFA) ----------
-- фактор әлі расталмаған: әкімші бұрынғыдай жұмыс істейді
insert into auth.mfa_factors (user_id, status) values ('00000000-0000-0000-0000-00000000000a', 'unverified');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  if not public.ao_is_admin() then raise exception 'FAIL: расталмаған фактор әкімшіні құлыптады'; end if;
  perform public.ao_admin_stats();
end $$;
reset role;
-- фактор расталды: aal1 сессиясында әкімші құқығы жоқ, оқушының функциясы да әкімшілікті ашпайды
update auth.mfa_factors set status = 'verified' where user_id = '00000000-0000-0000-0000-00000000000a';
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated', 'aal', 'aal1')::text, false);
set role authenticated;
do $$ begin
  if public.ao_is_admin() then raise exception 'FAIL: aal1 сессиясы әкімші болды'; end if;
  if public.ao_mfa_ok() then raise exception 'FAIL: ao_mfa_ok aal1'; end if;
  begin perform public.ao_admin_stats(); raise exception 'FAIL: aal1 статистика алды';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_block('00000000-0000-0000-0000-000000000001', 'x'); raise exception 'FAIL: aal1 бұғаттады';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_class_create('MFA-сыз'); raise exception 'FAIL: aal1 класс ашты';
  exception when sqlstate '42501' then null; end;
  if exists (select 1 from public.ao_profiles where id <> auth.uid()) then raise exception 'FAIL: aal1 басқалардың профилін көрді'; end if;
end $$;
reset role;
-- aal2 (код енгізілген сессия): бәрі ашық
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated', 'aal', 'aal2')::text, false);
set role authenticated;
do $$ begin
  if not public.ao_is_admin() then raise exception 'FAIL: aal2 әкімші емес'; end if;
  perform public.ao_admin_stats();
  if not exists (select 1 from public.ao_profiles where id <> auth.uid()) then raise exception 'FAIL: aal2 профильдерді көрмеді'; end if;
end $$;
reset role;
-- басқа пайдаланушылардың (фактор жоқ) кіруіне әсер жоқ
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$ begin
  if not public.ao_mfa_ok() then raise exception 'FAIL: факторсыз оқушы'; end if;
  if not public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: MFA оқушының доступын жапты'; end if;
end $$;
reset role;
delete from auth.mfa_factors;

-- ---------- Мұғалім екі факторлы кіру (MFA, 2026-12) ----------
-- фактор жоқ мұғалім бұрынғыдай: өз класын басқарады
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
set role authenticated;
do $$ begin
  if not public.ao_is_teacher() then raise exception 'FAIL: факторсыз мұғалім мұғалім емес'; end if;
  perform public.ao_admin_members((select id from t2_class));
  insert into public.ao_tests (title) values ('MFA тексеру тесті');
end $$;
reset role;
-- расталмаған фактор мұғалімді құлыптамайды
insert into auth.mfa_factors (user_id, status) values ('00000000-0000-0000-0000-0000000000b2', 'unverified');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
set role authenticated;
do $$ begin
  if not public.ao_is_teacher() then raise exception 'FAIL: расталмаған фактор мұғалімді құлыптады'; end if;
end $$;
reset role;
-- фактор расталды: aal1 сессиясы (құпиясөз ғана) - мұғалім құқығы жоқ: класс, мүшелер, тест банкі, жабық мазмұн
update auth.mfa_factors set status = 'verified' where user_id = '00000000-0000-0000-0000-0000000000b2';
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000b2', 'role', 'authenticated', 'aal', 'aal1')::text, false);
set role authenticated;
do $$ begin
  if public.ao_is_teacher() then raise exception 'FAIL: aal1 сессиясы мұғалім болды'; end if;
  if public.ao_can_manage((select id from t2_class)) then raise exception 'FAIL: aal1 өз класын басқарды'; end if;
  begin perform public.ao_admin_members((select id from t2_class)); raise exception 'FAIL: aal1 мүшелерді көрді';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_class_create('Кодсыз класс'); raise exception 'FAIL: aal1 класс ашты';
  exception when sqlstate '42501' then null; end;
  if exists (select 1 from public.ao_tests) then raise exception 'FAIL: aal1 тест банкін көрді'; end if;
  if public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: aal1 жабық мазмұнды мұғалім ретінде көрді'; end if;
end $$;
reset role;
-- aal2 (код енгізілген): бәрі қайта ашық
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000b2', 'role', 'authenticated', 'aal', 'aal2')::text, false);
set role authenticated;
do $$ begin
  if not public.ao_is_teacher() then raise exception 'FAIL: aal2 мұғалім емес'; end if;
  if not public.ao_can_manage((select id from t2_class)) then raise exception 'FAIL: aal2 өз класын басқармады'; end if;
  perform public.ao_admin_members((select id from t2_class));
  if not public.ao_can_view('python/lectures/week-0.html') then raise exception 'FAIL: aal2 жабық мазмұнды көрмеді'; end if;
  if not exists (select 1 from public.ao_tests where title = 'MFA тексеру тесті') then raise exception 'FAIL: aal2 өз тестін көрмеді'; end if;
  delete from public.ao_tests where title = 'MFA тексеру тесті';
end $$;
reset role;
delete from auth.mfa_factors;

-- ---------- Техникалық жұмыс режимі және резервтік көшірме (2026-12) ----------
set role anon;
do $$ begin
  if (public.ao_site_status()->>'maintenance')::boolean then raise exception 'FAIL: режим әдепкіде қосулы'; end if;
  begin perform public.ao_admin_set_maintenance(true, 'x', null); raise exception 'FAIL: anon режимді қосты';
  exception when insufficient_privilege then null; end;
  begin perform public.ao_admin_export(); raise exception 'FAIL: anon көшірме алды';
  exception when insufficient_privilege then null; end;
  begin perform count(*) from public.ao_settings; raise exception 'FAIL: anon ao_settings оқыды';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
-- оқушы мен мұғалім режимді қоса алмайды, көшірме ала алмайды
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
set role authenticated;
do $$ begin
  begin perform public.ao_admin_set_maintenance(true, 'x', null); raise exception 'FAIL: мұғалім режимді қосты';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_export(); raise exception 'FAIL: мұғалім көшірме алды';
  exception when sqlstate '42501' then null; end;
  begin perform public.ao_admin_site(); raise exception 'FAIL: мұғалім баптауды оқыды';
  exception when sqlstate '42501' then null; end;
end $$;
reset role;
-- Super Admin қосады: хабар жария, өткен мерзім қабылданбайды
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ declare r jsonb; begin
  begin perform public.ao_admin_set_maintenance(true, 'x', now() - interval '1 hour'); raise exception 'FAIL: өткен мерзім қабылданды';
  exception when sqlstate '22023' then null; end;
  r := public.ao_admin_set_maintenance(true, '  Дерекқор жаңартылуда, 20:00-ге дейін  ', now() + interval '2 hours');
  if not (r->>'active')::boolean or r->>'message' <> 'Дерекқор жаңартылуда, 20:00-ге дейін' then raise exception 'FAIL: режим қосылмады: %', r; end if;
  -- Super Admin-ге шектеу жоқ
  perform public.ao_admin_class_create('Техникалық жұмыс кезінде');
end $$;
reset role;
set role anon;
do $$ declare r jsonb := public.ao_site_status(); begin
  if not (r->>'maintenance')::boolean or r->>'message' <> 'Дерекқор жаңартылуда, 20:00-ге дейін' or r->>'until' is null then raise exception 'FAIL: жария күй: %', r; end if;
end $$;
reset role;
-- оқушы класқа қосыла алмайды, мұғалім жаңа класс аша алмайды (55000); бар деректі оқу жұмыс істейді
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
set role authenticated;
do $$ begin
  begin perform public.ao_join((select join_code from t2_class)); raise exception 'FAIL: режимде класқа қосылды';
  exception when sqlstate '55000' then null; end;
  perform public.ao_my_classes();
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
set role authenticated;
do $$ begin
  begin perform public.ao_admin_class_create('Жаңа класс'); raise exception 'FAIL: режимде мұғалім класс ашты';
  exception when sqlstate '55000' then null; end;
  perform public.ao_admin_members((select id from t2_class));
end $$;
reset role;
-- мерзімі өтсе - режим өзі өшеді
update public.ao_settings set maintenance_until = now() - interval '1 minute';
set role anon;
do $$ begin
  if (public.ao_site_status()->>'maintenance')::boolean then raise exception 'FAIL: мерзімі өткен режим әлі қосулы'; end if;
  if public.ao_site_status()->>'message' <> '' then raise exception 'FAIL: мерзімі өткен хабар көрінді'; end if;
end $$;
reset role;
-- Super Admin өшіреді; аудитте екеуі де; көшірме: барлық кесте, сандары дұрыс, аудитке жазылады
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ declare r jsonb; begin
  perform public.ao_admin_set_maintenance(false, 'ескі', null);
  if (public.ao_admin_site()->>'maintenance')::boolean or public.ao_admin_site()->>'message' <> '' then raise exception 'FAIL: режим өшпеді'; end if;
  if (select count(*) from public.ao_audit where action = 'site.maintenance') <> 2 then raise exception 'FAIL: режим аудитке жазылмады'; end if;
  r := public.ao_admin_export();
  if r->>'format' <> 'ao17-backup' or (r->>'version')::int <> 1 then raise exception 'FAIL: көшірме пішімі'; end if;
  if (r->'counts'->>'ao_profiles')::int <> (select count(*) from public.ao_profiles) then raise exception 'FAIL: профильдер саны'; end if;
  if (r->'counts'->>'ao_classes')::int <> (select count(*) from public.ao_classes) then raise exception 'FAIL: кластар саны'; end if;
  if jsonb_array_length(r->'tables'->'ao_members') <> (select count(*) from public.ao_members) then raise exception 'FAIL: мүшелер'; end if;
  if not (r->'tables' ?& array['ao_grants', 'ao_assignments', 'ao_access_grants', 'ao_tests', 'ao_attempts', 'ao_notices', 'ao_progress', 'ao_audit'])
    then raise exception 'FAIL: көшірмеде кесте жоқ'; end if;
  if not exists (select 1 from public.ao_audit where action = 'site.export') then raise exception 'FAIL: көшірме аудитке жазылмады'; end if;
end $$;
reset role;
delete from public.ao_classes where title = 'Техникалық жұмыс кезінде';

select 'platform_test: БАРЛЫҒЫ ӨТТІ' as result;
