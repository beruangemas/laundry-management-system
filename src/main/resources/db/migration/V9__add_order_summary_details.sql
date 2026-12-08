USE laundry_db;

-- Persist checkout details required by the customer order summary.
ALTER TABLE orders
    ADD COLUMN handover_method ENUM('SHOP', 'DELIVERY') NOT NULL DEFAULT 'SHOP' AFTER payment_method,
    ADD COLUMN scheduled_at DATETIME NULL AFTER due_at,
    ADD COLUMN scheduled_slot VARCHAR(32) NULL AFTER scheduled_at,
    ADD COLUMN delivery_address VARCHAR(500) NULL AFTER scheduled_slot,
    ADD COLUMN is_express BOOLEAN NOT NULL DEFAULT FALSE AFTER delivery_address,
    ADD COLUMN delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER is_express,
    ADD COLUMN promo_code VARCHAR(40) NULL AFTER delivery_fee,
    ADD COLUMN promo_discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER promo_code,
    ADD COLUMN turnaround_hours SMALLINT UNSIGNED NOT NULL DEFAULT 36 AFTER promo_discount,
    ADD CONSTRAINT chk_orders_delivery_fee CHECK (delivery_fee >= 0),
    ADD CONSTRAINT chk_orders_promo_discount CHECK (promo_discount >= 0);

-- These two DEMO records reproduce the unpaid drop-off and paid delivery
-- examples from the Order Summary design. DEMO-prefixed rows are local sample
-- data; this block does not create or overwrite non-demo orders.
UPDATE orders o
JOIN customers c ON c.email = 'aisyah.rahman@example.test'
SET o.customer_id = c.customer_id,
    o.order_date = '2026-12-08 01:15:00',
    o.created_at = '2026-12-08 01:15:00',
    o.due_at = '2026-12-09 23:00:00',
    o.total_amount = 45.00,
    o.status = 'RECEIVED',
    o.payment_method = 'BANK_TRANSFER',
    o.handover_method = 'SHOP',
    o.scheduled_at = '2026-12-09 11:00:00',
    o.scheduled_slot = '11:00 - 13:00',
    o.delivery_address = NULL,
    o.is_express = FALSE,
    o.delivery_fee = 0.00,
    o.promo_code = NULL,
    o.promo_discount = 0.00,
    o.turnaround_hours = 36
WHERE o.order_reference = 'DEMO-2602';

UPDATE order_details d
JOIN orders o ON o.order_id = d.order_id AND o.order_reference = 'DEMO-2602'
JOIN services s ON s.service_name = 'Wash and Iron'
SET d.service_id = s.service_id,
    d.service_name_at_order = s.service_name,
    d.billing_unit_at_order = 'KG',
    d.weight_kg = 5.000,
    d.quantity_pcs = NULL,
    d.unit_price_at_order = 9.00,
    d.total_price = 45.00;

UPDATE orders o
JOIN customers c ON c.email = 'aisyah.rahman@example.test'
SET o.customer_id = c.customer_id,
    o.order_date = '2026-12-08 01:15:00',
    o.created_at = '2026-12-08 01:15:00',
    o.due_at = '2026-12-10 09:00:00',
    o.total_amount = 76.20,
    o.status = 'WASHING',
    o.payment_method = 'E_WALLET',
    o.handover_method = 'DELIVERY',
    o.scheduled_at = '2026-12-09 09:00:00',
    o.scheduled_slot = '09:00 - 11:00',
    o.delivery_address = 'No. 12, Jalan Bangi 3/2, Bandar Baru Bangi, 43650 Selangor',
    o.is_express = TRUE,
    o.delivery_fee = 6.00,
    o.promo_code = 'FRESH10',
    o.promo_discount = 7.80,
    o.turnaround_hours = 24
WHERE o.order_reference = 'DEMO-2603';

UPDATE order_details d
JOIN orders o ON o.order_id = d.order_id AND o.order_reference = 'DEMO-2603'
JOIN services s ON s.service_name = 'Wash and Fold'
SET d.service_id = s.service_id,
    d.service_name_at_order = s.service_name,
    d.billing_unit_at_order = 'KG',
    d.weight_kg = 8.000,
    d.quantity_pcs = NULL,
    d.unit_price_at_order = 6.50,
    d.total_price = 52.00;

-- Normalize the sample history, then record the current washing transition.
UPDATE order_status_history h
JOIN orders o ON o.order_id = h.order_id
SET h.previous_status = NULL,
    h.new_status = CASE o.order_reference WHEN 'DEMO-2602' THEN 'RECEIVED' ELSE 'RECEIVED' END,
    h.changed_at = o.order_date,
    h.change_note = 'Order placed.'
WHERE o.order_reference IN ('DEMO-2602', 'DEMO-2603');

INSERT INTO order_status_history
    (order_id, previous_status, new_status, changed_at, changed_by_employee_id, change_note)
SELECT o.order_id, 'RECEIVED', 'WASHING', '2026-12-08 01:40:00', o.employee_id,
       'Laundry picked up and washing started.'
FROM orders o
WHERE o.order_reference = 'DEMO-2603'
  AND NOT EXISTS (
      SELECT 1 FROM order_status_history h
      WHERE h.order_id = o.order_id AND h.new_status = 'WASHING'
  );

UPDATE payments p
JOIN orders o ON o.order_id = p.order_id AND o.order_reference = 'DEMO-2603'
SET p.payment_date = '2026-12-08 01:18:00',
    p.payment_method = 'E_WALLET',
    p.amount_paid = 76.20,
    p.payment_reference = 'DEMO-PAY-2603';

INSERT INTO payments
    (order_id, payment_date, payment_method, amount_paid, payment_reference, recorded_by_employee_id)
SELECT o.order_id, '2026-12-08 01:18:00', 'E_WALLET', 76.20, 'DEMO-PAY-2603', o.employee_id
FROM orders o
WHERE o.order_reference = 'DEMO-2603'
  AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id);
