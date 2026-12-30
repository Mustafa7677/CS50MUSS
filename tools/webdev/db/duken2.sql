-- © 2026 AO17 командасы. All Rights Reserved. Оқу дерекқоры: адамдар мен сандар ойдан құрылған.
-- @like duken
-- @name Дүкен, екінші нұсқа
-- @about Кестелері бірдей, деректері басқа: сұрау жауапты жаттап алмағанын тексеруге арналған.
DELETE FROM order_items WHERE order_id % 6 = 1;
DELETE FROM orders WHERE id % 6 = 1;
UPDATE products SET price = price + 500 WHERE id % 4 = 1;
UPDATE products SET stock = stock - 9 WHERE id % 3 = 2 AND stock > 20;
UPDATE products SET weight = NULL WHERE id = 7;
UPDATE customers SET city = 'Тараз' WHERE id IN (4, 13);
UPDATE customers SET email = NULL WHERE id = 8;
INSERT INTO products VALUES (23, 'Велосипед шамы', 2, 3900, 27, 140), (24, 'Глобус', 1, 7200, 0, 610);
INSERT INTO customers VALUES (15, 'Сәуле Ыбырай', 'Павлодар', NULL, '2026-04-01');
INSERT INTO orders VALUES (31, 15, '2026-04-09', 'жаңа'), (32, 12, '2026-04-11', 'жолда');
INSERT INTO order_items VALUES (31, 23, 2, 3900), (31, 17, 1, 14900), (32, 9, 1, 11500), (32, 2, 10, 180);
