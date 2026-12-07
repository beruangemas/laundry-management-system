# Laundry Management System Database Structure Draft

## Purpose and scope

This draft expands the database ERD in the [CSC584 proposal](CSC584-Laundry-Management-System-Proposal.pdf) into a column-level data dictionary. It keeps the proposal's main entities and clarifies their names, data types, constraints, and relationships. It adds order status history and shop locations to preserve the progress audit trail and support location-based reporting.

The initial schema has been applied to the local MySQL 8.0.30 server on port 3307 in the `laundry_db` database. Its versioned SQL source is `src/main/resources/db/migration/V1__create_laundry_schema.sql`; later schema changes are additive migrations in the same directory. Migrations are not run automatically when the Java application starts.

## Relationship overview

```mermaid
erDiagram
    CUSTOMERS ||--o{ ORDERS : places
    SHOP_LOCATIONS ||--o{ ORDERS : handles
    EMPLOYEES o|--o{ ORDERS : handles
    ORDERS ||--|{ ORDER_DETAILS : contains
    SERVICES ||--o{ ORDER_DETAILS : prices
    ORDERS ||--o| PAYMENTS : has
    ORDERS ||--o{ ORDER_STATUS_HISTORY : tracks
    EMPLOYEES o|--o{ ORDER_STATUS_HISTORY : changes
```

An order belongs to one customer and one shop location. The location records where the order is handled, allowing reports to group revenue and workflow by branch. Existing orders are assigned to a neutral `Main branch` record by migration `V7`; replace its address and contact details with the real shop information. An order can be created before an employee is assigned, so `employee_id` is nullable until staff takes responsibility. Each order has one or more order details and can have zero or one full payment. The unique payment-to-order constraint prevents a second payment record for the same order.

## Naming changes from the proposal ERD

| Proposal name | Draft name | Reason |
| --- | --- | --- |
| `CUSTOMERS` | `customers` | Retains the entity and uses consistent lowercase snake case. |
| `EMPLOYEE` | `employees` | Uses the same plural naming pattern as other entity tables. |
| `ORDERS` | `orders` | Retained with normalized column names. |
| `PAYMENT` | `payments` | Uses the same plural naming pattern and supports zero or one payment per order. |
| `Table` | `order_details` | Replaces the generic ERD name with the role of the table. `order_items` would also be a valid name. |
| `SERVICES` | `services` | Retained with an explicit billing unit. |
| — | `shop_locations` | Adds a shop/branch entity so orders and reports can be scoped to a real location. |

## Table definitions

### `customers`

One row for each customer account and profile.

| Column | MySQL type | Key and rules | Description |
| --- | --- | --- | --- |
| `customer_id` | `INT UNSIGNED` | Primary key, auto increment | Internal customer identifier. |
| `full_name` | `VARCHAR(120)` | Not null | Customer's display name. |
| `contact_number` | `VARCHAR(30)` | Not null | Phone number stored as text to preserve leading zeroes and symbols. |
| `date_of_birth` | `DATE` | Not null | Customer date of birth, matching the required registration form. |
| `joined_at` | `TIMESTAMP` | Not null, default current timestamp | Account creation time. |
| `email` | `VARCHAR(254)` | Not null, unique | Login and contact email. Normalize to lowercase before saving. |
| `password_hash` | `VARCHAR(255)` | Not null | One-way password hash. Never store the raw password. |
| `is_active` | `BOOLEAN` | Not null, default `TRUE` | Supports deactivation without deleting order history. |

### `employees`

One row for each staff or administrator account. The proposal's `role` field controls access.

| Column | MySQL type | Key and rules | Description |
| --- | --- | --- | --- |
| `employee_id` | `INT UNSIGNED` | Primary key, auto increment | Internal employee identifier. |
| `full_name` | `VARCHAR(120)` | Not null | Employee's display name. |
| `contact_number` | `VARCHAR(30)` | Nullable | Employee phone number. |
| `email` | `VARCHAR(254)` | Not null, unique | Employee login and contact email. |
| `password_hash` | `VARCHAR(255)` | Not null | One-way password hash. |
| `role` | `ENUM('STAFF','ADMIN')` | Not null, default `STAFF` | Role used for authorization. |
| `profile_image_path` | `VARCHAR(500)` | Nullable | Relative path or URL for a profile image; keep image files outside the database. |
| `joined_at` | `TIMESTAMP` | Not null, default current timestamp | Employee record creation time. |
| `is_active` | `BOOLEAN` | Not null, default `TRUE` | Supports deactivation while preserving audit references. |

### `services`

The current catalogue of laundry services. A service has one billing unit.

| Column | MySQL type | Key and rules | Description |
| --- | --- | --- | --- |
| `service_id` | `INT UNSIGNED` | Primary key, auto increment | Internal service identifier. |
| `service_name` | `VARCHAR(120)` | Not null, unique | Name shown in the catalogue and order form. |
| `description` | `VARCHAR(500)` | Nullable | Short service description. |
| `billing_unit` | `ENUM('KG','PCS')` | Not null | Whether the service price applies per kilogram or per piece. |
| `service_price` | `DECIMAL(10,2)` | Not null, check `>= 0` | Current price for one billing unit. |
| `estimated_hours` | `SMALLINT UNSIGNED` | Nullable | Expected turnaround time in hours. |
| `is_active` | `BOOLEAN` | Not null, default `TRUE` | Hides a service from new orders without breaking historical orders. |
| `created_at` | `TIMESTAMP` | Not null, default current timestamp | Record creation time. |
| `updated_at` | `TIMESTAMP` | Not null, auto-updated | Last catalogue change time. |

### `shop_locations`

One row for each physical shop or branch. Keep a stable location code so application references do not depend on editable display names.

| Column | MySQL type | Key and rules | Description |
| --- | --- | --- | --- |
| `location_id` | `INT UNSIGNED` | Primary key, auto increment | Internal location identifier. |
| `location_code` | `VARCHAR(24)` | Not null, unique | Stable code such as `MAIN`; use this for seeded/default location lookup. |
| `location_name` | `VARCHAR(120)` | Not null | Name shown in location selectors and reports. |
| `address_line` | `VARCHAR(255)` | Nullable | Street address. |
| `city` | `VARCHAR(100)` | Nullable | City or town. |
| `state` | `VARCHAR(100)` | Nullable | State or region. |
| `postcode` | `VARCHAR(20)` | Nullable | Postal code, stored as text to preserve leading zeroes. |
| `contact_number` | `VARCHAR(30)` | Nullable | Branch contact number. |
| `is_active` | `BOOLEAN` | Not null, default `TRUE` | Inactive locations remain available in historical order records. |
| `created_at` | `TIMESTAMP` | Not null, default current timestamp | Record creation time. |
| `updated_at` | `TIMESTAMP` | Not null, auto-updated | Last location update time. |

### `orders`

One row per customer order. Workflow status is stored here; payment is represented separately in `payments`.

| Column | MySQL type | Key and rules | Description |
| --- | --- | --- | --- |
| `order_id` | `INT UNSIGNED` | Primary key, auto increment | Internal order identifier. |
| `location_id` | `INT UNSIGNED` | Not null, foreign key to `shop_locations.location_id` | Branch responsible for this order; captured on the order so historical reports stay attributable. |
| `order_reference` | `VARCHAR(24)` | Not null, unique | Human-readable order reference shown in the UI. |
| `customer_id` | `INT UNSIGNED` | Not null, foreign key to `customers.customer_id` | Customer who owns the order. |
| `employee_id` | `INT UNSIGNED` | Nullable, foreign key to `employees.employee_id` | Staff member currently responsible for the order. |
| `order_date` | `DATETIME` | Not null, default current timestamp | Time the order was placed. Store timestamps consistently in UTC. |
| `due_at` | `DATETIME` | Nullable | Expected completion time. |
| `total_amount` | `DECIMAL(12,2)` | Not null, default `0.00`, check `>= 0` | Total calculated from order details. Recalculate it in the same transaction when details change. |
| `status` | `ENUM('RECEIVED','WASHING','DRYING','IRONING','READY_FOR_PICKUP','COLLECTED','CANCELLED')` | Not null, default `RECEIVED` | Current workflow stage. Allowed transitions must also be checked in Java. |
| `notes` | `VARCHAR(1000)` | Nullable | Optional handling instructions. |
| `created_at` | `TIMESTAMP` | Not null, default current timestamp | Record creation time. |
| `updated_at` | `TIMESTAMP` | Not null, auto-updated | Last order change time. |

### `order_details`

One row per service line in an order. This expands the proposal's generic `Table` entity. Price and service name are snapshotted so catalogue edits do not change an old invoice.

| Column | MySQL type | Key and rules | Description |
| --- | --- | --- | --- |
| `order_details_id` | `INT UNSIGNED` | Primary key, auto increment | Internal order-line identifier. |
| `order_id` | `INT UNSIGNED` | Not null, foreign key to `orders.order_id` | Parent order. |
| `service_id` | `INT UNSIGNED` | Not null, foreign key to `services.service_id` | Catalogue service selected for the line. |
| `service_name_at_order` | `VARCHAR(120)` | Not null | Service name when the order was placed. |
| `billing_unit_at_order` | `ENUM('KG','PCS')` | Not null | Billing unit captured when the order was placed. |
| `weight_kg` | `DECIMAL(8,3)` | Nullable, positive when present | Weight for a KG-based line. |
| `quantity_pcs` | `INT UNSIGNED` | Nullable, positive when present | Piece count for a PCS-based line. |
| `unit_price_at_order` | `DECIMAL(10,2)` | Not null, check `>= 0` | Unit price captured when the order was placed. |
| `total_price` | `DECIMAL(12,2)` | Not null, check `>= 0` | Server-calculated line total. It must equal the selected quantity times the saved unit price. |

Exactly one measurement column should be populated: `weight_kg` for `KG`, or `quantity_pcs` for `PCS`. Validate that the measurement agrees with `billing_unit_at_order` in Java. Add a database `CHECK` constraint for the one-of-two rule when deploying on a MySQL version that enforces check constraints.

### `payments`

One row for a full settlement. An unpaid order has no row in this table.

| Column | MySQL type | Key and rules | Description |
| --- | --- | --- | --- |
| `payment_id` | `INT UNSIGNED` | Primary key, auto increment | Internal payment identifier. |
| `order_id` | `INT UNSIGNED` | Not null, unique, foreign key to `orders.order_id` | Enforces at most one payment record per order. |
| `payment_date` | `DATETIME` | Not null, default current timestamp | Time the payment was recorded. Store timestamps consistently in UTC. |
| `payment_method` | `ENUM('CASH','CARD','BANK_TRANSFER','E_WALLET','OTHER')` | Not null | Payment method recorded by staff. |
| `amount_paid` | `DECIMAL(12,2)` | Not null, check `> 0` | Full amount received. Java must check it equals the order amount in the payment transaction. |
| `payment_reference` | `VARCHAR(100)` | Nullable, unique | External transaction or receipt reference, if available. |
| `recorded_by_employee_id` | `INT UNSIGNED` | Nullable, foreign key to `employees.employee_id` | Employee who recorded the payment; nullable for a system-recorded payment. |

If partial payments or refunds are introduced later, change this relationship to allow multiple payment transactions and add explicit payment/refund states.

### `order_status_history`

One row for each order status change. This is an added table to preserve the order progress and responsibility history.

| Column | MySQL type | Key and rules | Description |
| --- | --- | --- | --- |
| `history_id` | `INT UNSIGNED` | Primary key, auto increment | Internal history identifier. |
| `order_id` | `INT UNSIGNED` | Not null, foreign key to `orders.order_id` | Order whose status changed. |
| `previous_status` | `ENUM('RECEIVED','WASHING','DRYING','IRONING','READY_FOR_PICKUP','COLLECTED','CANCELLED')` | Nullable | Status before the change; null for the initial status. |
| `new_status` | `ENUM('RECEIVED','WASHING','DRYING','IRONING','READY_FOR_PICKUP','COLLECTED','CANCELLED')` | Not null | New status after the change. |
| `changed_at` | `DATETIME` | Not null, default current timestamp | Time of the status change, stored in UTC. |
| `changed_by_employee_id` | `INT UNSIGNED` | Nullable, foreign key to `employees.employee_id` | Employee who made the change; null for an automatic system change. |
| `change_note` | `VARCHAR(500)` | Nullable | Optional reason or note for the change. |

## Relationships and integrity rules

| Relationship | Cardinality | Integrity rule |
| --- | --- | --- |
| `shop_locations` to `orders` | One location to many orders | Keep locations referenced by orders; deactivate instead of deleting. |
| `customers` to `orders` | One customer to many orders | Do not delete a customer with order history; set `is_active = FALSE` instead. |
| `employees` to `orders` | One employee to many assigned orders | Employee assignment may be null until staff takes the order. Do not delete employees referenced by orders. |
| `orders` to `order_details` | One order to one or more details | Create or update the order and all of its details in one database transaction. |
| `services` to `order_details` | One service to many details | Deactivate services instead of deleting them. Preserve saved service and price snapshots on old order details. |
| `orders` to `payments` | One order to zero or one full payment | A unique `payments.order_id` prevents duplicate settlement records. |
| `orders` to `order_status_history` | One order to many status changes | Insert the history row in the same transaction as each status update. |

Use `DECIMAL`, not floating-point types, for money. Use foreign keys with restrictive deletion for customers, employees, services, locations, and orders. Add indexes for `orders(customer_id, order_date)`, `orders(location_id, order_date)`, `orders(status, due_at)`, and `order_status_history(order_id, changed_at)` in addition to the primary and unique keys.

## Implementation alignment

Java customer registration now uses `customers(full_name, contact_number, date_of_birth, email, password_hash)`. Passwords are stored as salted PBKDF2-SHA256 hashes. `V2__seed_demo_data.sql` supplies sample customers, employees (including the four project administrators), and service catalog entries. `V7__add_shop_locations.sql` creates the location table and safely associates all previously saved orders with the seeded `MAIN` location. Add the actual shop address and contact details to that location before using location reports operationally.
