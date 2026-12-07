USE laundry_db;

-- Local/demo data only. Order references are prefixed DEMO and inserts are repeatable.
-- Do not apply this migration to a production database.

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
       'Demo seed order for dashboard sample data.'
FROM (
    SELECT 'DEMO-2601' AS order_reference, 'aisyah.rahman@example.test' AS email, 'Wash and Fold' AS service_name, 5.000 AS quantity, 'RECEIVED' AS status, 0 AS days_ago, 1 AS due_days
    UNION ALL SELECT 'DEMO-2602', 'daniel.lim@example.test', 'Wash and Iron', 3.500, 'WASHING', 1, 1
    UNION ALL SELECT 'DEMO-2603', 'aisyah.rahman@example.test', 'Comforter Cleaning', 2.000, 'DRYING', 2, 0
    UNION ALL SELECT 'DEMO-2604', 'daniel.lim@example.test', 'Wash and Fold', 7.250, 'IRONING', 0, 2
    UNION ALL SELECT 'DEMO-2605', 'aisyah.rahman@example.test', 'Wash and Iron', 4.000, 'READY_FOR_PICKUP', 2, -1
    UNION ALL SELECT 'DEMO-2606', 'daniel.lim@example.test', 'Comforter Cleaning', 1.000, 'COLLECTED', 4, -2
    UNION ALL SELECT 'DEMO-2607', 'aisyah.rahman@example.test', 'Wash and Fold', 2.500, 'CANCELLED', 6, -4
    UNION ALL SELECT 'DEMO-2608', 'daniel.lim@example.test', 'Wash and Iron', 6.000, 'RECEIVED', 10, 3
    UNION ALL SELECT 'DEMO-2609', 'aisyah.rahman@example.test', 'Comforter Cleaning', 1.000, 'WASHING', 15, 2
    UNION ALL SELECT 'DEMO-2610', 'daniel.lim@example.test', 'Wash and Fold', 9.000, 'READY_FOR_PICKUP', 3, 0
    UNION ALL SELECT 'DEMO-2611', 'aisyah.rahman@example.test', 'Wash and Iron', 2.000, 'COLLECTED', 8, -5
    UNION ALL SELECT 'DEMO-2612', 'daniel.lim@example.test', 'Comforter Cleaning', 3.000, 'IRONING', 1, 2
) AS d
JOIN customers c ON c.email = d.email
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
FROM (
    SELECT 'DEMO-2601' AS order_reference, 'Wash and Fold' AS service_name, 5.000 AS quantity
    UNION ALL SELECT 'DEMO-2602', 'Wash and Iron', 3.500
    UNION ALL SELECT 'DEMO-2603', 'Comforter Cleaning', 2.000
    UNION ALL SELECT 'DEMO-2604', 'Wash and Fold', 7.250
    UNION ALL SELECT 'DEMO-2605', 'Wash and Iron', 4.000
    UNION ALL SELECT 'DEMO-2606', 'Comforter Cleaning', 1.000
    UNION ALL SELECT 'DEMO-2607', 'Wash and Fold', 2.500
    UNION ALL SELECT 'DEMO-2608', 'Wash and Iron', 6.000
    UNION ALL SELECT 'DEMO-2609', 'Comforter Cleaning', 1.000
    UNION ALL SELECT 'DEMO-2610', 'Wash and Fold', 9.000
    UNION ALL SELECT 'DEMO-2611', 'Wash and Iron', 2.000
    UNION ALL SELECT 'DEMO-2612', 'Comforter Cleaning', 3.000
) AS d
JOIN orders o ON o.order_reference = d.order_reference
JOIN services s ON s.service_name = d.service_name
WHERE NOT EXISTS (
    SELECT 1 FROM order_details existing WHERE existing.order_id = o.order_id
);

INSERT INTO order_status_history
    (order_id, previous_status, new_status, changed_at, changed_by_employee_id, change_note)
SELECT o.order_id, NULL, o.status, o.order_date, o.employee_id, 'Initial demo order status.'
FROM orders o
WHERE o.order_reference LIKE 'DEMO-26%'
  AND NOT EXISTS (
      SELECT 1
      FROM order_status_history h
      WHERE h.order_id = o.order_id AND h.previous_status IS NULL
  );

INSERT INTO payments
    (order_id, payment_date, payment_method, amount_paid, payment_reference, recorded_by_employee_id)
SELECT o.order_id,
       o.order_date,
       CASE o.order_reference WHEN 'DEMO-2606' THEN 'CASH' ELSE 'E_WALLET' END,
       o.total_amount,
       CONCAT('DEMO-PAY-', SUBSTRING(o.order_reference, 6)),
       o.employee_id
FROM orders o
WHERE o.order_reference IN ('DEMO-2606', 'DEMO-2611')
  AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id);

COMMIT;
