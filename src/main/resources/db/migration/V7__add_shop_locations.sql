USE laundry_db;

-- Add real, reportable shop locations without rewriting prior migrations.
CREATE TABLE shop_locations (
    location_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    location_code VARCHAR(24) NOT NULL,
    location_name VARCHAR(120) NOT NULL,
    address_line VARCHAR(255) NULL,
    city VARCHAR(100) NULL,
    state VARCHAR(100) NULL,
    postcode VARCHAR(20) NULL,
    contact_number VARCHAR(30) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (location_id),
    CONSTRAINT uq_shop_locations_code UNIQUE (location_code),
    INDEX idx_shop_locations_active_name (is_active, location_name)
) ENGINE=InnoDB;

-- Existing records belong to the single shop represented by the current app.
-- Replace the contact/address fields with the real shop details when available.
INSERT INTO shop_locations (location_code, location_name)
VALUES ('MAIN', 'Main branch');

ALTER TABLE orders
    ADD COLUMN location_id INT UNSIGNED NULL AFTER order_id;

UPDATE orders
SET location_id = (
    SELECT location_id
    FROM shop_locations
    WHERE location_code = 'MAIN'
);

ALTER TABLE orders
    MODIFY COLUMN location_id INT UNSIGNED NOT NULL,
    ADD CONSTRAINT fk_orders_location
        FOREIGN KEY (location_id) REFERENCES shop_locations (location_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    ADD INDEX idx_orders_location_date (location_id, order_date);
