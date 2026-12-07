USE laundry_db;

-- Store the customer's selected payment method on each order separately from
-- payments, which records money actually received. Existing non-demo payment
-- records keep their recorded method; orders without a payment record receive
-- deterministic sample methods for the current local demo dataset.
ALTER TABLE orders
    ADD COLUMN payment_method ENUM('CASH', 'CARD', 'BANK_TRANSFER', 'E_WALLET', 'OTHER') NULL
    AFTER status;

UPDATE orders o
LEFT JOIN payments p ON p.order_id = o.order_id
SET o.payment_method = COALESCE(
    p.payment_method,
    CASE MOD(o.order_id, 4)
        WHEN 0 THEN 'CASH'
        WHEN 1 THEN 'BANK_TRANSFER'
        WHEN 2 THEN 'CARD'
        ELSE 'E_WALLET'
    END
)
WHERE o.payment_method IS NULL;

ALTER TABLE orders
    MODIFY COLUMN payment_method ENUM('CASH', 'CARD', 'BANK_TRANSFER', 'E_WALLET', 'OTHER') NOT NULL;
