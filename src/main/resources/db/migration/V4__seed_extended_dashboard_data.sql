USE laundry_db;

-- Local/demo data only. Adds more dashboard history without creating duplicate rows.
-- Do not apply this migration to a production database.

DROP TEMPORARY TABLE IF EXISTS demo_dashboard_seed_numbers;
DROP TEMPORARY TABLE IF EXISTS demo_dashboard_orders;

CREATE TEMPORARY TABLE demo_dashboard_seed_numbers (
    n TINYINT UNSIGNED NOT NULL PRIMARY KEY
);

INSERT INTO demo_dashboard_seed_numbers (n) VALUES
    (1), (2), (3), (4), (5), (6), (7), (8), (9), (10),
    (11), (12), (13), (14), (15), (16), (17), (18), (19), (20),
    (21), (22), (23), (24), (25), (26), (27), (28), (29), (30),
    (31), (32), (33), (34), (35), (36), (37), (38), (39), (40),
    (41), (42), (43), (44), (45), (46), (47), (48);

CREATE TEMPORARY TABLE demo_dashboard_orders AS
SELECT n,
       CONCAT('DEMO-27', LPAD(n, 2, '0')) AS order_reference,
       CASE WHEN MOD(n, 2) = 1
           THEN 'aisyah.rahman@example.test'
           ELSE 'daniel.lim@example.test'
       END AS customer_email,
       CASE MOD(n, 3)
           WHEN 1 THEN 'Wash and Fold'
           WHEN 2 THEN 'Wash and Iron'
           ELSE 'Comforter Cleaning'
       END AS service_name,
       CASE MOD(n, 3)
           WHEN 0 THEN 1 + MOD(n, 4)
           ELSE 1.250 + MOD(n * 3, 60) / 10.0
       END AS quantity,
       CASE MOD(n - 1, 7)
           WHEN 0 THEN 'RECEIVED'
           WHEN 1 THEN 'WASHING'
           WHEN 2 THEN 'DRYING'
           WHEN 3 THEN 'IRONING'
           WHEN 4 THEN 'READY_FOR_PICKUP'
           WHEN 5 THEN 'COLLECTED'
           ELSE 'CANCELLED'
       END AS status,
       MOD(n * 7, 60) AS days_ago,
       CASE WHEN MOD(n, 4) = 0 THEN -MOD(n, 5) ELSE MOD(n, 4) + 1 END AS due_days
FROM demo_dashboard_seed_numbers;

START TRANSACTION;

INSERT INTO orders
    (order_reference, customer_id, employee_id, order_date, due_at, total_amount, status, notes)
SELECT d.order_reference,
       c.customer_id,
       e.employee_id,
       DATE_SUB(CURRENT_TIMESTAMP, INTERVAL d.days_ago DAY),
       DATE_ADD(CURRENT_TIMESTAMP, INTERVAL d.due_days DAY),
       ROUND(s.service_price * d.quantity, 2),
       d.status,
       'Additional demo order for dashboard charts.'
FROM demo_dashboard_orders d
JOIN customers c ON c.email = d.customer_email
JOIN services s ON s.service_name = d.service_name AND s.is_active = TRUE
LEFT JOIN employees e ON e.email = 'admin@example.test'
WHERE NOT EXISTS (
    SELECT 1 FROM orders existing WHERE existing.order_reference = d.order_reference
);

INSERT INTO order_details
    (order_id, service_id, service_name_at_order, billing_unit_at_order,
     weight_kg, quantity_pcs, unit_price_at_order, total_price)
SELECT o.order_id,
       s.service_id,
       s.service_name,
       s.billing_unit,
       CASE WHEN s.billing_unit = 'KG' THEN d.quantity ELSE NULL END,
       CASE WHEN s.billing_unit = 'PCS' THEN CAST(d.quantity AS UNSIGNED) ELSE NULL END,
       s.service_price,
       ROUND(s.service_price * d.quantity, 2)
FROM demo_dashboard_orders d
JOIN orders o ON o.order_reference = d.order_reference
JOIN services s ON s.service_name = d.service_name
WHERE NOT EXISTS (
    SELECT 1 FROM order_details existing WHERE existing.order_id = o.order_id
);

INSERT INTO order_status_history
    (order_id, previous_status, new_status, changed_at, changed_by_employee_id, change_note)
SELECT o.order_id, NULL, o.status, o.order_date, o.employee_id, 'Initial extended demo status.'
FROM demo_dashboard_orders d
JOIN orders o ON o.order_reference = d.order_reference
WHERE NOT EXISTS (
    SELECT 1
    FROM order_status_history h
    WHERE h.order_id = o.order_id AND h.previous_status IS NULL
);

INSERT INTO payments
    (order_id, payment_date, payment_method, amount_paid, payment_reference, recorded_by_employee_id)
SELECT o.order_id,
       o.order_date,
       CASE WHEN MOD(d.n, 2) = 0 THEN 'E_WALLET' ELSE 'CARD' END,
       o.total_amount,
       CONCAT('DEMO-PAY-27', LPAD(d.n, 2, '0')),
       o.employee_id
FROM demo_dashboard_orders d
JOIN orders o ON o.order_reference = d.order_reference
WHERE o.status = 'COLLECTED'
  AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id);

COMMIT;

DROP TEMPORARY TABLE demo_dashboard_orders;
DROP TEMPORARY TABLE demo_dashboard_seed_numbers;
