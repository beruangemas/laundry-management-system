CREATE DATABASE IF NOT EXISTS laundry_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE laundry_db;

CREATE TABLE customers (
    customer_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    contact_number VARCHAR(30) NOT NULL,
    date_of_birth DATE NOT NULL,
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (customer_id),
    CONSTRAINT uq_customers_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE employees (
    employee_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    contact_number VARCHAR(30) NULL,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('STAFF', 'ADMIN') NOT NULL DEFAULT 'STAFF',
    profile_image_path VARCHAR(500) NULL,
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (employee_id),
    CONSTRAINT uq_employees_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE services (
    service_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    service_name VARCHAR(120) NOT NULL,
    description VARCHAR(500) NULL,
    billing_unit ENUM('KG', 'PCS') NOT NULL,
    service_price DECIMAL(10, 2) NOT NULL,
    estimated_hours SMALLINT UNSIGNED NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (service_id),
    CONSTRAINT uq_services_name UNIQUE (service_name),
    CONSTRAINT chk_services_price CHECK (service_price >= 0)
) ENGINE=InnoDB;

CREATE TABLE orders (
    order_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_reference VARCHAR(24) NOT NULL,
    customer_id INT UNSIGNED NOT NULL,
    employee_id INT UNSIGNED NULL,
    order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    due_at DATETIME NULL,
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    status ENUM(
        'RECEIVED', 'WASHING', 'DRYING', 'IRONING',
        'READY_FOR_PICKUP', 'COLLECTED', 'CANCELLED'
    ) NOT NULL DEFAULT 'RECEIVED',
    notes VARCHAR(1000) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (order_id),
    CONSTRAINT uq_orders_reference UNIQUE (order_reference),
    CONSTRAINT chk_orders_total CHECK (total_amount >= 0),
    CONSTRAINT fk_orders_customer
        FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_orders_employee
        FOREIGN KEY (employee_id) REFERENCES employees (employee_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    INDEX idx_orders_customer_date (customer_id, order_date),
    INDEX idx_orders_status_due (status, due_at),
    INDEX idx_orders_employee_date (employee_id, order_date)
) ENGINE=InnoDB;

CREATE TABLE order_details (
    order_details_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id INT UNSIGNED NOT NULL,
    service_id INT UNSIGNED NOT NULL,
    service_name_at_order VARCHAR(120) NOT NULL,
    billing_unit_at_order ENUM('KG', 'PCS') NOT NULL,
    weight_kg DECIMAL(8, 3) NULL,
    quantity_pcs INT UNSIGNED NULL,
    unit_price_at_order DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(12, 2) NOT NULL,
    PRIMARY KEY (order_details_id),
    CONSTRAINT chk_order_details_measurement CHECK (
        (billing_unit_at_order = 'KG'
            AND weight_kg IS NOT NULL AND weight_kg > 0
            AND quantity_pcs IS NULL)
        OR
        (billing_unit_at_order = 'PCS'
            AND quantity_pcs IS NOT NULL AND quantity_pcs > 0
            AND weight_kg IS NULL)
    ),
    CONSTRAINT chk_order_details_unit_price CHECK (unit_price_at_order >= 0),
    CONSTRAINT chk_order_details_total CHECK (total_price >= 0),
    CONSTRAINT fk_order_details_order
        FOREIGN KEY (order_id) REFERENCES orders (order_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_order_details_service
        FOREIGN KEY (service_id) REFERENCES services (service_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    INDEX idx_order_details_service (service_id)
) ENGINE=InnoDB;

CREATE TABLE payments (
    payment_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id INT UNSIGNED NOT NULL,
    payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    payment_method ENUM('CASH', 'CARD', 'BANK_TRANSFER', 'E_WALLET', 'OTHER') NOT NULL,
    amount_paid DECIMAL(12, 2) NOT NULL,
    payment_reference VARCHAR(100) NULL,
    recorded_by_employee_id INT UNSIGNED NULL,
    PRIMARY KEY (payment_id),
    CONSTRAINT uq_payments_order UNIQUE (order_id),
    CONSTRAINT uq_payments_reference UNIQUE (payment_reference),
    CONSTRAINT chk_payments_amount CHECK (amount_paid > 0),
    CONSTRAINT fk_payments_order
        FOREIGN KEY (order_id) REFERENCES orders (order_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_payments_employee
        FOREIGN KEY (recorded_by_employee_id) REFERENCES employees (employee_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE order_status_history (
    history_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id INT UNSIGNED NOT NULL,
    previous_status ENUM(
        'RECEIVED', 'WASHING', 'DRYING', 'IRONING',
        'READY_FOR_PICKUP', 'COLLECTED', 'CANCELLED'
    ) NULL,
    new_status ENUM(
        'RECEIVED', 'WASHING', 'DRYING', 'IRONING',
        'READY_FOR_PICKUP', 'COLLECTED', 'CANCELLED'
    ) NOT NULL,
    changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    changed_by_employee_id INT UNSIGNED NULL,
    change_note VARCHAR(500) NULL,
    PRIMARY KEY (history_id),
    CONSTRAINT fk_order_status_history_order
        FOREIGN KEY (order_id) REFERENCES orders (order_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_order_status_history_employee
        FOREIGN KEY (changed_by_employee_id) REFERENCES employees (employee_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    INDEX idx_order_status_history_order_time (order_id, changed_at)
) ENGINE=InnoDB;
