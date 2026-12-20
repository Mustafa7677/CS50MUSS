-- Қауіпсіздік регрессия тесттері (CI-де anon рөлімен жүреді). Кез келген сәтсіздік — exception.
set role anon;

do $$
declare c text;
begin
  c := public.cs50kz_class_create('CI қауіпсіздік', 'mugalim9')->>'code';
  perform public.cs50kz_push('KZ-CISE-CTST', 'secret12', 'Тест', c, '{}'::jsonb, '{}'::jsonb);

  -- 1) NULL / бос / қате құпиялар өтпеуі керек
  begin perform public.cs50kz_class_view(c, null); raise exception 'FAIL: class_view NULL өтті'; exception when sqlstate '22023' then null; end;
  begin perform public.cs50kz_class_view(c, ''); raise exception 'FAIL: class_view бос өтті'; exception when sqlstate '22023' then null; end;
  begin perform public.cs50kz_class_view(c, 'wrongpass'); raise exception 'FAIL: class_view қате пароль өтті'; exception when sqlstate '28000' then null; end;
  begin perform public.cs50kz_class_remove(c, null, 'KZ-CISE-CTST'); raise exception 'FAIL: class_remove NULL өтті'; exception when sqlstate '22023' then null; end;
  begin perform public.cs50kz_leave_class('KZ-CISE-CTST', null); raise exception 'FAIL: leave_class NULL өтті'; exception when sqlstate '22023' then null; end;
  begin perform public.cs50kz_pull('KZ-CISE-CTST', null); raise exception 'FAIL: pull NULL өтті'; exception when sqlstate '22023' then null; end;
  begin perform public.cs50kz_pull('KZ-CISE-CTST', 'wrongwrong'); raise exception 'FAIL: pull қате құпия өтті'; exception when sqlstate '28000' then null; end;
  begin perform public.cs50kz_push('KZ-CISE-CTST', 'wrongwrong', 'X', null, '{}'::jsonb, '{}'::jsonb); raise exception 'FAIL: push қате құпия өтті'; exception when sqlstate '28000' then null; end;

  -- 2) Кестелерді тікелей оқу жабық
  begin perform count(*) from public.cs50kz_students; raise exception 'FAIL: students кестесі ашық'; exception when insufficient_privilege then null; end;
  begin perform count(*) from public.cs50kz_classes; raise exception 'FAIL: classes кестесі ашық'; exception when insufficient_privilege then null; end;
  begin perform count(*) from public.cs50kz_feedback; raise exception 'FAIL: feedback кестесі ашық'; exception when insufficient_privilege then null; end;

  -- 3) Оқушы әлі сыныпта (жоғарыдағы шабуылдар ештеңе өзгертпеді)
  if jsonb_array_length(public.cs50kz_class_view(c, 'mugalim9')->'students') <> 1 then
    raise exception 'FAIL: оқушы сыныптан жоғалды';
  end if;

  -- 4) Мұғалім шығарса, оқушының p_class=null push-ы оны қайта қоспайды
  perform public.cs50kz_class_remove(c, 'mugalim9', 'KZ-CISE-CTST');
  perform public.cs50kz_push('KZ-CISE-CTST', 'secret12', 'Тест', null, '{}'::jsonb, '{}'::jsonb);
  if jsonb_array_length(public.cs50kz_class_view(c, 'mugalim9')->'students') <> 0 then
    raise exception 'FAIL: шығарылған оқушы қайта қосылды';
  end if;
  -- 5) Тапсырманы тек мұғалім қоя алады; лекция атауы тексеріледі
  begin perform public.cs50kz_class_set_task(c, null, 'week-3', null, 'x'); raise exception 'FAIL: set_task NULL өтті'; exception when sqlstate '22023' then null; end;
  begin perform public.cs50kz_class_set_task(c, 'wrongpass', 'week-3', null, 'x'); raise exception 'FAIL: set_task қате пароль өтті'; exception when sqlstate '28000' then null; end;
  begin perform public.cs50kz_class_set_task(c, 'mugalim9', 'week-99', null, 'x'); raise exception 'FAIL: set_task жоқ лекция өтті'; exception when sqlstate '22023' then null; end;
  perform public.cs50kz_class_set_task(c, 'mugalim9', 'week-3', '2026-10-10', 'Жұмаға дейін');
  if (public.cs50kz_class_view(c, 'mugalim9')->'task'->>'lecture') <> 'week-3' then raise exception 'FAIL: тапсырма сақталмады'; end if;
  -- 6) Сынып көрінісі: тек өз құпиясымен, аттарсыз; бөтен мәтін summary-ді бұзбайды
  perform public.cs50kz_push('KZ-CISE-PLS1', 'secret12', 'А', c, '{}'::jsonb, '{"r":"111100000000","t":"5"}'::jsonb);
  perform public.cs50kz_push('KZ-CISE-PLS2', 'secret12', 'Б', c, '{}'::jsonb, '{"r":"110000000000","t":"abc"}'::jsonb);
  begin perform public.cs50kz_class_pulse('KZ-CISE-PLS1', null); raise exception 'FAIL: pulse NULL өтті'; exception when sqlstate '22023' then null; end;
  begin perform public.cs50kz_class_pulse('KZ-CISE-PLS1', 'wrongwrong'); raise exception 'FAIL: pulse қате құпия өтті'; exception when sqlstate '28000' then null; end;
  if public.cs50kz_class_pulse('KZ-CISE-PLS2', 'secret12') is distinct from
     '{"size":2,"rank":2,"my_read":2,"avg_read":3.0,"max_read":4,"active7":2,"task_done":1}'::jsonb then
    raise exception 'FAIL: pulse қате: %', public.cs50kz_class_pulse('KZ-CISE-PLS2', 'secret12');
  end if;
  if public.cs50kz_class_pulse('KZ-CISE-CTST', 'secret12') is not null then raise exception 'FAIL: сыныпсыз pulse'; end if;
  -- 7) Хабарламаны тек мұғалім жаза алады; оқушы pull арқылы көреді
  begin perform public.cs50kz_class_set_msg(c, null, 'x'); raise exception 'FAIL: set_msg NULL өтті'; exception when sqlstate '22023' then null; end;
  begin perform public.cs50kz_class_set_msg(c, 'wrongpass', 'x'); raise exception 'FAIL: set_msg қате пароль өтті'; exception when sqlstate '28000' then null; end;
  perform public.cs50kz_class_set_msg(c, 'mugalim9', '  Ертең бақылау жұмысы  ');
  if (public.cs50kz_pull('KZ-CISE-PLS1', 'secret12')->'class_msg'->>'text') is distinct from 'Ертең бақылау жұмысы' then raise exception 'FAIL: хабарлама оқушыға жетпеді'; end if;
  perform public.cs50kz_class_set_msg(c, 'mugalim9', '');
  if (public.cs50kz_class_view(c, 'mugalim9')->'msg') <> 'null'::jsonb then raise exception 'FAIL: хабарлама өшпеді'; end if;
  -- 5) Өтінімдер: пилот пен ерте тіркелу қабылданады (бұрын pilot шектеуден өтпейтін), белгісіз түр - жоқ; санақ та
  perform public.cs50kz_feedback_send('pilot', 'schools.html', 'Мектеп не колледж', '№ 1 мектеп', 'Байланыс: +7 700 000 00 00', null);
  perform public.cs50kz_feedback_send('waitlist', 'programs.html', 'AO17 CS: компьютерлік ғылым', 'Айгүл', 'Байланыс: @aigul', null);
  begin perform public.cs50kz_feedback_send('hack', 'x.html', '', '', 'x', null); raise exception 'FAIL: белгісіз өтінім түрі қабылданды';
  exception when check_violation then null; end;
  perform public.cs50kz_track('waitlist', '');
  -- 8) Кері байланыс: спамнан қорғаныс. Тұз бен жіберушілер кестесі anon-ға жабық
  begin perform count(*) from public.cs50kz_feedback_src; raise exception 'FAIL: feedback_src кестесі ашық'; exception when insufficient_privilege then null; end;
  begin perform count(*) from public.cs50kz_private; raise exception 'FAIL: private кестесі (тұз) ашық'; exception when insufficient_privilege then null; end;
  begin perform public.cs50kz_req_source(); raise exception 'FAIL: req_source anon-ға ашық'; exception when insufficient_privilege then null; end;
  raise notice 'Қауіпсіздік тесттері: бәрі өтті ✓';
end $$;

-- Кері байланыс: бір жіберушіге жеке шектеу (Supabase API-дегідей request.headers арқылы)
do $$
declare r jsonb; first_id bigint; i int;
begin
  perform set_config('request.headers', '{"x-forwarded-for": "203.0.113.7, 10.0.0.1", "cf-connecting-ip": "198.51.100.23"}', true);
  r := public.cs50kz_feedback_send('idea', 'index.html', '', '', 'Спам тесті 1', null);
  first_id := (r->>'id')::bigint;
  if first_id is null or r ? 'duplicate' then raise exception 'FAIL: бірінші хабар қабылданбады: %', r; end if;
  -- дәл сол мәтін қайта: жаңа жазба жоқ, бұрынғы id
  r := public.cs50kz_feedback_send('idea', 'index.html', '', '', '  Спам тесті 1  ', null);
  if (r->>'id')::bigint <> first_id or not (r->>'duplicate')::boolean then raise exception 'FAIL: қайталанған хабар жаңа жазба болды: %', r; end if;
  for i in 2..5 loop perform public.cs50kz_feedback_send('idea', 'index.html', '', '', 'Спам тесті ' || i, null); end loop;
  -- 6-хабар 10 минут ішінде: тоқтатылады
  begin perform public.cs50kz_feedback_send('idea', 'index.html', '', '', 'Спам тесті 6', null); raise exception 'FAIL: 6-хабар өтті';
  exception when sqlstate '54000' then null; end;
  -- басқа жіберуші (Cloudflare-дің IP-і басқа; x-forwarded-for жалған болса да) - еркін
  perform set_config('request.headers', '{"x-forwarded-for": "198.51.100.23", "cf-connecting-ip": "192.0.2.44"}', true);
  r := public.cs50kz_feedback_send('idea', 'index.html', '', '', 'Басқа адамның хабары', null);
  if r->>'id' is null then raise exception 'FAIL: басқа жіберуші тоқтатылды'; end if;
  -- x-forwarded-for-ды ауыстырса да, cf-connecting-ip бірдей болса - сол жіберуші
  perform set_config('request.headers', '{"x-forwarded-for": "1.2.3.4", "cf-connecting-ip": "198.51.100.23"}', true);
  begin perform public.cs50kz_feedback_send('idea', 'index.html', '', '', 'Спам тесті 7', null); raise exception 'FAIL: x-forwarded-for ауыстыру шектеуден құтқарды';
  exception when sqlstate '54000' then null; end;
  perform set_config('request.headers', '', true);
  raise notice 'Кері байланыс шектеуі: бәрі өтті ✓';
end $$;
-- IP-дің өзі сақталмайды (service рөлімен тексеру)
reset role;
do $$ begin
  if exists (select 1 from public.cs50kz_feedback_src where src like '%198.51%' or src like '%203.0%') then raise exception 'FAIL: IP ашық сақталды'; end if;
  if (select count(distinct src) from public.cs50kz_feedback_src) <> 2 then raise exception 'FAIL: жіберушілер саны: %', (select count(distinct src) from public.cs50kz_feedback_src); end if;
  if exists (select 1 from public.cs50kz_feedback_src where src !~ '^[0-9a-f]{64}$') then raise exception 'FAIL: хэш емес'; end if;
  delete from public.cs50kz_feedback_src;
end $$;
set role anon;
