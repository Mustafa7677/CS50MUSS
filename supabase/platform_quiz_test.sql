-- © 2026 AO17 командасы. All Rights Reserved.
-- Мұғалім тесттері мен хабарландырулардың тесттері (platform_test.sql-дан кейін, сол дерекқорда жүреді):
--   psql -v ON_ERROR_STOP=1 -f supabase/platform_test_stub.sql -f supabase/platform.sql -f supabase/platform_test.sql -f supabase/platform_quiz_test.sql
-- Өз пайдаланушылары бар, алдыңғы тесттердің күйіне тәуелді емес. Кез келген сәтсіздік - exception.

-- ---------- бағалау (ішкі функциялар, тікелей) ----------
do $$
declare q jsonb := '[
  {"id":"a","type":"one","q":"1","o":["x","y","z"],"a":1},
  {"id":"b","type":"many","q":"2","o":["x","y","z","w"],"a":[0,2],"pts":2},
  {"id":"c","type":"text","q":"3","a":["Астана","Astana"]},
  {"id":"d","type":"num","q":"4","a":{"v":3.14,"tol":0.01}}]';
  g jsonb;
begin
  perform public.ao_test_check(q);
  g := public.ao_quiz_grade(q, '{"a":1,"b":[2,0],"c":"  астана. ","d":"3,145"}', '{}');
  if (g->>'score')::numeric <> 5 or (g->>'max')::numeric <> 5 then raise exception 'FAIL: толық дұрыс жауап: %', g; end if;
  g := public.ao_quiz_grade(q, '{"a":"1","b":[0],"c":"Алматы","d":"abc"}', '{}');
  if (g->>'score')::numeric <> 0 then raise exception 'FAIL: қате жауаптар ұпай алды: %', g; end if;
  g := public.ao_quiz_grade(q, '{"b":[0,2,3]}', '{"c":0.5}');
  if (g->>'score')::numeric <> 0.5 then raise exception 'FAIL: артық нұсқа не қолмен ұпай: %', g; end if;
  g := public.ao_quiz_grade(q, '{}', '{"a":99}');
  if (g->>'score')::numeric <> 1 then raise exception 'FAIL: қолмен ұпай шектелмеді: %', g; end if;
  begin perform public.ao_test_check('[{"id":"a","type":"one","q":"1","o":["x","y"],"a":5}]'); raise exception 'FAIL: жоқ нұсқа дұрыс болды';
  exception when sqlstate '22023' then null; end;
  begin perform public.ao_test_check('[{"id":"a","type":"one","q":"1","o":["x","y"],"a":0},{"id":"a","type":"text","q":"2","a":["x"]}]');
        raise exception 'FAIL: қайталанған id өтті';
  exception when sqlstate '22023' then null; end;
  begin perform public.ao_test_check('[{"id":"a","type":"num","q":"1","a":{"v":"x"}}]'); raise exception 'FAIL: сан жауабы мәтін';
  exception when sqlstate '22023' then null; end;
  begin perform public.ao_test_check('[{"id":"a","type":"text","q":"1","a":["x"],"pts":"many"}]'); raise exception 'FAIL: ұпай мәтін';
  exception when sqlstate '22023' then null; end;
end $$;

-- ---------- пайдаланушылар ----------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'quiz_t1@example.com'),
  ('00000000-0000-0000-0000-0000000000c2', 'quiz_t2@example.com'),
  ('00000000-0000-0000-0000-0000000000d1', 'quiz_s1@example.com'),
  ('00000000-0000-0000-0000-0000000000d2', 'quiz_s2@example.com'),
  ('00000000-0000-0000-0000-0000000000d3', 'quiz_out@example.com');
update public.ao_profiles set role = 'teacher' where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2');

create or replace function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, false);
$$;
create temp table qt (k text primary key, v text);
grant all on qt to authenticated;

-- ---------- мұғалім 1: тест және класс ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
set role authenticated;
do $$ declare c public.ao_classes; tid bigint; empty_id bigint; begin
  c := public.ao_admin_class_create('Тест класы');
  insert into qt values ('class', c.id::text), ('code', c.join_code);
  begin insert into public.ao_tests (title, questions) values ('Қате', '[{"id":"a","type":"one","q":"?","o":["x"],"a":0}]');
        raise exception 'FAIL: бір нұсқалы сұрақ сақталды';
  exception when sqlstate '22023' then null; end;
  insert into public.ao_tests (title, intro, questions, time_limit, attempts, reveal) values ('  Бақылау 1 ', 'Сәттілік',
    '[{"id":"a","type":"one","q":"2+2?","o":["3","4","5"],"a":1,"ex":"2+2=4"},
      {"id":"b","type":"many","q":"Жай сандар?","o":["2","4","5","9"],"a":[0,2]},
      {"id":"c","type":"text","q":"Астана?","a":["Астана"]},
      {"id":"d","type":"num","q":"pi?","a":{"v":3.14,"tol":0.01}}]', 10, 1, 'after_close')
  returning id into tid;
  insert into qt values ('test', tid::text);
  if (select title from public.ao_tests where id = tid) <> 'Бақылау 1' then raise exception 'FAIL: атауы тазаланбады'; end if;
  insert into public.ao_tests (title) values ('Бос') returning id into empty_id;
  begin insert into public.ao_assignments (class_id, kind, target, title) values (c.id, 'quiz', 't' || empty_id, 'Бос');
        raise exception 'FAIL: бос тест берілді';
  exception when sqlstate '22023' then null; end;
  begin insert into public.ao_assignments (class_id, kind, target, title) values (c.id, 'quiz', 't999999', 'Жоқ');
        raise exception 'FAIL: жоқ тест берілді';
  exception when sqlstate '42501' then null; end;
  insert into public.ao_assignments (class_id, kind, target, title) values (c.id, 'quiz', 't' || tid, 'Бақылау 1');
  insert into qt select 'asg', id::text from public.ao_assignments where class_id = c.id and kind = 'quiz';
  begin update public.ao_tests set owner = '00000000-0000-0000-0000-0000000000c2' where id = tid;
        if (select owner from public.ao_tests where id = tid) <> auth.uid() then raise exception 'FAIL: иесі өзгерді'; end if;
  end;
end $$;
reset role;

-- ---------- мұғалім 2: бөтен тестті көрмейді, бере алмайды ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
set role authenticated;
do $$ declare c public.ao_classes; begin
  c := public.ao_admin_class_create('Бөтен класс');
  if (select count(*) from public.ao_tests) <> 0 then raise exception 'FAIL: мұғалім бөтен тестті көрді'; end if;
  begin insert into public.ao_assignments (class_id, kind, target, title) values (c.id, 'quiz', 't' || (select v from qt where k = 'test'), 'Ұрлық');
        raise exception 'FAIL: бөтен тест берілді';
  exception when sqlstate '42501' then null; end;
  update public.ao_tests set title = 'хак';   -- RLS: ешбір жол өзгермейді
  begin perform public.ao_quiz_results((select v from qt where k = 'asg')::bigint); raise exception 'FAIL: бөтен нәтижелер';
  exception when sqlstate '42501' then null; end;
end $$;
reset role;

-- ---------- оқушылар қосылады ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
set role authenticated;
do $$ begin perform public.ao_join((select v from qt where k = 'code')); end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
set role authenticated;
do $$ begin perform public.ao_join((select v from qt where k = 'code')); end $$;
reset role;

-- ---------- оқушы 1: жауап кілтін көрмейді, тапсырады, әрекет саны ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
set role authenticated;
do $$ declare asg bigint := (select v from qt where k = 'asg')::bigint; o jsonb; s jsonb; s2 jsonb; r jsonb; q jsonb; begin
  if (select count(*) from public.ao_tests) <> 0 then raise exception 'FAIL: оқушы тест кілтін оқыды'; end if;
  begin perform count(*) from public.ao_attempts; raise exception 'FAIL: оқушы attempts кестесін оқыды';
  exception when insufficient_privilege then null; end;
  begin insert into public.ao_tests (title) values ('Оқушы тесті'); raise exception 'FAIL: оқушы тест құрды';
  exception when insufficient_privilege or sqlstate '42501' then null; end;
  o := public.ao_quiz_open(asg);
  if not (o->>'can_start')::boolean or (o->>'count')::int <> 4 or (o->>'max')::numeric <> 4 or (o->>'attempts')::int <> 1 then
    raise exception 'FAIL: open: %', o; end if;
  s := public.ao_quiz_start(asg);
  if jsonb_array_length(s->'questions') <> 4 then raise exception 'FAIL: start сұрақтар саны'; end if;
  for q in select x from jsonb_array_elements(s->'questions') x loop
    if q ? 'a' or q ? 'ex' then raise exception 'FAIL: start жауапты жіберді: %', q; end if;
  end loop;
  if s->>'ends' is null then raise exception 'FAIL: уақыт шегі жоқ'; end if;
  s2 := public.ao_quiz_start(asg);
  if s2->>'attempt' <> s->>'attempt' then raise exception 'FAIL: start жаңа әрекет ашты'; end if;
  insert into qt values ('att1', s->>'attempt');
  perform public.ao_quiz_save((s->>'attempt')::bigint, '{"a":1}');
  if (public.ao_quiz_start(asg)->'answers'->>'a') <> '1' then raise exception 'FAIL: сақталған жауап қайтпады'; end if;
  begin perform public.ao_quiz_review((s->>'attempt')::bigint); raise exception 'FAIL: тапсырмай талдау';
  exception when sqlstate '42501' then null; end;
  r := public.ao_quiz_submit((s->>'attempt')::bigint, '{"a":1,"b":[2,0],"c":"астана","d":3.141}');
  if (r->>'score')::numeric <> 4 or not (r->>'pass')::boolean or (r->>'left')::int <> 0 then raise exception 'FAIL: submit: %', r; end if;
  r := public.ao_quiz_submit((s->>'attempt')::bigint, '{}');   -- қайта тапсыру бағаны бұзбайды
  if (r->>'score')::numeric <> 4 then raise exception 'FAIL: қайта тапсыру бағаны өзгертті'; end if;
  begin perform public.ao_quiz_save((s->>'attempt')::bigint, '{}'); raise exception 'FAIL: тапсырылғаннан кейін сақталды';
  exception when sqlstate '55000' then null; end;
  begin perform public.ao_quiz_start(asg); raise exception 'FAIL: әрекет шегі';
  exception when sqlstate '55000' then null; end;
  o := public.ao_quiz_open(asg);
  if (o->>'why') <> 'no_attempts' or not (o->>'review')::boolean then raise exception 'FAIL: open тапсырғаннан кейін: %', o; end if;
  r := public.ao_quiz_review((s->>'attempt')::bigint);
  if jsonb_array_length(r->'questions') <> 4 then raise exception 'FAIL: талдау'; end if;
  if (select best_pct from public.ao_my_quiz_results() where assignment_id = asg) <> 100 then raise exception 'FAIL: my_quiz_results'; end if;
end $$;
reset role;

-- ---------- оқушы 2: басқаның әрекетіне тие алмайды; уақыты біткен әрекет сақталған жауаппен жабылады ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
set role authenticated;
do $$ declare asg bigint := (select v from qt where k = 'asg')::bigint; s jsonb; begin
  begin perform public.ao_quiz_submit((select v from qt where k = 'att1')::bigint, '{}'); raise exception 'FAIL: басқаның әрекеті';
  exception when sqlstate 'P0002' then null; end;
  begin perform public.ao_quiz_review((select v from qt where k = 'att1')::bigint); raise exception 'FAIL: басқаның талдауы';
  exception when sqlstate 'P0002' then null; end;
  s := public.ao_quiz_start(asg);
  insert into qt values ('att2', s->>'attempt');
  perform public.ao_quiz_save((s->>'attempt')::bigint, '{"a":1,"c":"Алматы"}');
end $$;
reset role;
update public.ao_attempts set started_at = now() - interval '20 minutes', deadline = now() - interval '10 minutes'
 where id = (select v from qt where k = 'att2')::bigint;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
set role authenticated;
do $$ declare asg bigint := (select v from qt where k = 'asg')::bigint; o jsonb; begin
  begin perform public.ao_quiz_save((select v from qt where k = 'att2')::bigint, '{"a":1,"b":[0,2],"c":"Астана","d":3.14}');
        raise exception 'FAIL: уақыт біткеннен кейін сақталды';
  exception when sqlstate '55000' then null; end;
  o := public.ao_quiz_open(asg);
  if (o->>'why') <> 'no_attempts' or (o->'past'->0->>'score')::numeric <> 1 then raise exception 'FAIL: автоматты жабу: %', o; end if;
end $$;
reset role;

-- ---------- сырттағы адам тестті ашпайды ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d3');
set role authenticated;
do $$ begin
  begin perform public.ao_quiz_open((select v from qt where k = 'asg')::bigint); raise exception 'FAIL: мүше емес тестті ашты';
  exception when sqlstate 'P0002' then null; end;
  begin perform public.ao_quiz_start((select v from qt where k = 'asg')::bigint); raise exception 'FAIL: мүше емес бастады';
  exception when sqlstate 'P0002' then null; end;
  if exists (select 1 from public.ao_my_notices()) then raise exception 'FAIL: бөтен хабарландыру'; end if;
end $$;
reset role;

-- ---------- мұғалім 1: нәтижелер, қосымша әрекет, қолмен ұпай, құлып, ашылу уақыты, хабарландыру ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
set role authenticated;
do $$ declare asg bigint := (select v from qt where k = 'asg')::bigint; tid bigint := (select v from qt where k = 'test')::bigint;
  r jsonb; begin
  r := public.ao_quiz_results(asg);
  if jsonb_array_length(r->'members') <> 2 then raise exception 'FAIL: results мүшелер саны'; end if;
  if (select count(*) from public.ao_quiz_class((select v from qt where k = 'class')::uuid)) <> 2 then raise exception 'FAIL: quiz_class'; end if;
  r := public.ao_quiz_override((select v from qt where k = 'att2')::bigint, 'c', 1);
  if (r->>'score')::numeric <> 2 then raise exception 'FAIL: override: %', r; end if;
  r := public.ao_quiz_override((select v from qt where k = 'att2')::bigint, 'c', null);
  if (r->>'score')::numeric <> 1 then raise exception 'FAIL: override алу: %', r; end if;
  begin perform public.ao_quiz_override((select v from qt where k = 'att2')::bigint, 'zz', 1); raise exception 'FAIL: жоқ сұрақ';
  exception when sqlstate 'P0002' then null; end;
  perform public.ao_quiz_extra(asg, '00000000-0000-0000-0000-0000000000d2', 1);
  begin perform public.ao_quiz_extra(asg, '00000000-0000-0000-0000-0000000000d3', 1); raise exception 'FAIL: мүше еместі қосты';
  exception when sqlstate 'P0002' then null; end;
  begin update public.ao_tests set questions = '[{"id":"a","type":"text","q":"?","a":["x"]}]' where id = tid;
        raise exception 'FAIL: басталған тесттің сұрақтары өзгерді';
  exception when sqlstate '55000' then null; end;
  update public.ao_tests set title = 'Бақылау 1 (жаңа)', reveal = 'none' where id = tid;
  insert into public.ao_notices (class_id, body, pinned) values ((select v from qt where k = 'class')::uuid, 'Ертең бақылау', true);
end $$;
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
set role authenticated;
do $$ declare asg bigint := (select v from qt where k = 'asg')::bigint; s jsonb; r jsonb; begin
  if (public.ao_quiz_open(asg)->>'attempts')::int <> 2 then raise exception 'FAIL: қосымша әрекет көрінбеді'; end if;
  s := public.ao_quiz_start(asg);
  if (s->>'n')::int <> 2 then raise exception 'FAIL: екінші әрекет нөмірі'; end if;
  r := public.ao_quiz_submit((s->>'attempt')::bigint, '{"a":0}');
  if r->>'score' is not null then raise exception 'FAIL: reveal=none бағаны көрсетті'; end if;
  if (select best_pct from public.ao_my_quiz_results() where assignment_id = asg) is not null then raise exception 'FAIL: reveal=none пайыз'; end if;
  begin perform public.ao_quiz_review((s->>'attempt')::bigint); raise exception 'FAIL: reveal=none талдау';
  exception when sqlstate '42501' then null; end;
  if (select count(*) from public.ao_my_notices()) <> 1 then raise exception 'FAIL: хабарландыру көрінбеді'; end if;
  begin insert into public.ao_notices (class_id, body) values ((select v from qt where k = 'class')::uuid, 'спам'); raise exception 'FAIL: оқушы хабарландыру жазды';
  exception when insufficient_privilege or sqlstate '42501' then null; end;
end $$;
reset role;

-- техникалық жұмыс режимі (2026-12): жаңа әрекет басталмайды, түсінікті себеппен
update public.ao_settings set maintenance = true, maintenance_until = null;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
set role authenticated;
do $$ begin
  begin perform public.ao_quiz_start((select v from qt where k = 'asg')::bigint); raise exception 'FAIL: режимде жаңа әрекет басталды';
  exception when sqlstate '55000' then
    if sqlerrm not like '%техникалық жұмыс%' then raise exception 'FAIL: режимнің себебі емес: %', sqlerrm; end if;
  end;
end $$;
reset role;
update public.ao_settings set maintenance = false;

-- ашылу уақыты, мерзім өтуі, әрекетті өшіру, тестті өшіру
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
set role authenticated;
do $$ declare asg bigint := (select v from qt where k = 'asg')::bigint; begin
  perform public.ao_quiz_reset((select v from qt where k = 'att1')::bigint);
  update public.ao_assignments set opens_at = now() + interval '1 day', due_at = now() + interval '2 days' where id = asg;
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
set role authenticated;
do $$ declare o jsonb; begin
  o := public.ao_quiz_open((select v from qt where k = 'asg')::bigint);
  if o->>'why' <> 'not_open' or (o->>'used')::int <> 0 then raise exception 'FAIL: ашылу уақыты не reset: %', o; end if;
  begin perform public.ao_quiz_start((select v from qt where k = 'asg')::bigint); raise exception 'FAIL: ашылмаған тест басталды';
  exception when sqlstate '55000' then null; end;
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
set role authenticated;
do $$ begin
  delete from public.ao_tests where id = (select v from qt where k = 'test')::bigint;
  if exists (select 1 from public.ao_assignments where kind = 'quiz') then raise exception 'FAIL: тест өшсе де тапсырма қалды'; end if;
end $$;
reset role;
do $$ begin
  if exists (select 1 from public.ao_attempts) then raise exception 'FAIL: әрекеттер өшпеді'; end if;
end $$;

select 'platform_quiz_test: БАРЛЫҒЫ ӨТТІ' as result;
