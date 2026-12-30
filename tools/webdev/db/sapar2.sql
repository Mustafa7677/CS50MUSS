-- © 2026 AO17 командасы. All Rights Reserved. Оқу дерекқоры: адамдар мен сандар ойдан құрылған.
-- @like sapar
-- @name Сапар, екінші нұсқа
-- @about Кестелері бірдей, деректері басқа: сұрау жауапты жаттап алмағанын тексеруге арналған.
DELETE FROM tickets WHERE id % 4 = 3;
UPDATE trips SET price = price + 300 WHERE id % 3 = 1;
UPDATE trips SET bus = 'MAN', seats = 49 WHERE id % 5 = 0;
INSERT INTO cities VALUES (13, 'Семей', 'Абай облысы');
INSERT INTO routes VALUES (14, 9, 13, 330, 280), (15, 13, 9, 330, 285);
INSERT INTO trips VALUES (37, 14, '2026-05-08 16:00', 'Yutong', 45, 3800), (38, 15, '2026-05-09 08:00', 'Setra', 51, 3800);
INSERT INTO tickets VALUES (59, 37, 'Ерлан Сабыр', 7, 'ересек', 3800), (60, 37, 'Дана Арман', 8, 'бала', 1900), (61, 36, 'Сәуле Марат', 21, 'ересек', 2500);
