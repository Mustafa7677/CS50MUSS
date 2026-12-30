-- © 2026 AO17 командасы. All Rights Reserved. Оқу дерекқоры: адамдар мен сандар ойдан құрылған.
-- @like kitaphana
-- @name Кітапхана, екінші нұсқа
-- @about Кестелері бірдей, деректері басқа: сұрау жауапты жаттап алмағанын тексеруге арналған.
DELETE FROM loans WHERE id % 5 = 2;
UPDATE loans SET returned = NULL WHERE id IN (21, 30, 34);
UPDATE books SET pages = pages + 41 WHERE id % 3 = 1;
UPDATE books SET copies = copies + 2 WHERE id % 4 = 0;
DELETE FROM books WHERE id = 23;
INSERT INTO authors VALUES (11, 'Болат Сейдір', 1983, 'Орал');
INSERT INTO books VALUES (27, 'Бұлттар мекені', 11, 'фантастика', 2024, 330, 2), (28, 'Құмдағы із', 9, 'тарих', 2006, 265, 3);
INSERT INTO readers VALUES (17, 'Самат Ерік', 9, '2025-12-12'), (18, 'Меруерт Айдос', NULL, '2024-08-30');
INSERT INTO loans VALUES (43, 27, 17, '2026-05-20', NULL), (44, 2, 14, '2026-05-21', '2026-05-29'), (45, 28, 2, '2026-05-22', NULL);
