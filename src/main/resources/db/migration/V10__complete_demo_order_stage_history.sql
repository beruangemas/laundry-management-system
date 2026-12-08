USE laundry_db;

-- Demo fixtures initially stored only their final status. Add a synthetic but
-- ordered status timeline for demo records so the stepper can show dates for
-- completed stages. Never infer history for non-demo/customer orders.
UPDATE order_status_history h
JOIN orders o ON o.order_id = h.order_id
SET h.changed_at = DATE_ADD(o.order_date, INTERVAL CASE o.status
        WHEN 'WASHING' THEN 1
        WHEN 'DRYING' THEN 4
        WHEN 'IRONING' THEN 12
        WHEN 'READY_FOR_PICKUP' THEN 36
        WHEN 'COLLECTED' THEN 48
        ELSE 0
    END HOUR),
    h.change_note = CASE o.status
        WHEN 'WASHING' THEN 'Washing started.'
        WHEN 'DRYING' THEN 'Drying started.'
        WHEN 'IRONING' THEN 'Ironing started.'
        WHEN 'READY_FOR_PICKUP' THEN 'Ready for pickup.'
        WHEN 'COLLECTED' THEN 'Order collected.'
        ELSE h.change_note
    END
WHERE o.order_reference LIKE 'DEMO-%'
  AND o.status IN ('WASHING', 'DRYING', 'IRONING', 'READY_FOR_PICKUP', 'COLLECTED')
  AND h.new_status = o.status
  AND h.changed_at = o.order_date;

INSERT INTO order_status_history
    (order_id, previous_status, new_status, changed_at, changed_by_employee_id, change_note)
SELECT o.order_id,
       CASE stage.status_code
           WHEN 'RECEIVED' THEN NULL
           ELSE stage.previous_status
       END,
       stage.status_code,
       DATE_ADD(o.order_date, INTERVAL stage.hours_after_order HOUR),
       o.employee_id,
       stage.change_note
FROM orders o
JOIN (
    SELECT 'RECEIVED' AS status_code, NULL AS previous_status, 0 AS stage_rank,
           0 AS hours_after_order, 'Order received.' AS change_note
    UNION ALL SELECT 'WASHING', 'RECEIVED', 1, 1, 'Washing started.'
    UNION ALL SELECT 'DRYING', 'WASHING', 2, 4, 'Drying started.'
    UNION ALL SELECT 'IRONING', 'DRYING', 3, 12, 'Ironing started.'
    UNION ALL SELECT 'READY_FOR_PICKUP', 'IRONING', 4, 36, 'Ready for pickup.'
    UNION ALL SELECT 'COLLECTED', 'READY_FOR_PICKUP', 5, 48, 'Order collected.'
) AS stage
    ON CASE o.status
        WHEN 'RECEIVED' THEN 0
        WHEN 'WASHING' THEN 1
        WHEN 'DRYING' THEN 2
        WHEN 'IRONING' THEN 3
        WHEN 'READY_FOR_PICKUP' THEN 4
        WHEN 'COLLECTED' THEN 5
        ELSE -1
    END >= stage.stage_rank
WHERE o.order_reference LIKE 'DEMO-%'
  AND NOT EXISTS (
      SELECT 1
      FROM order_status_history existing
      WHERE existing.order_id = o.order_id
        AND existing.new_status = stage.status_code
  );
