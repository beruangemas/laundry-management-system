USE laundry_db;

-- Demo-only credentials: customer CustomerDemo!2026, employee EmployeeDemo!2026.
-- Both password_hash values use the application's PBKDF2-SHA256 format.
-- Do not use these demo accounts in a deployed environment.

INSERT IGNORE INTO customers
    (full_name, contact_number, date_of_birth, email, password_hash)
VALUES
    ('Aisyah Rahman', '012-345-6789', '1998-04-12', 'aisyah.rahman@example.test',
     'pbkdf2-sha256$210000$bG1zQ3VzdERlbW9TYWx0MDE$tEhn+oKYuEmo4Sj+PUwaQyrwTvtvZ5e6fnSDHbDsWIc'),
    ('Daniel Lim', '016-234-5678', '1995-09-23', 'daniel.lim@example.test',
     'pbkdf2-sha256$210000$bG1zQ3VzdERlbW9TYWx0MDE$tEhn+oKYuEmo4Sj+PUwaQyrwTvtvZ5e6fnSDHbDsWIc');

INSERT IGNORE INTO employees
    (full_name, contact_number, email, password_hash, role)
VALUES
    ('Demo Laundry Admin', '011-2222-3333', 'admin@example.test',
     'pbkdf2-sha256$210000$bG1zRW1wRGVtb1NhbHQwMDAx$KZlW7qGVot5NxLsP/XItb9dK+pjaLxyq0Xse+A7trCc', 'ADMIN');

-- Project administrator accounts. Contact numbers below are synthetic samples.
INSERT IGNORE INTO employees
    (full_name, contact_number, email, password_hash, role)
VALUES
    ('MUHAMMAD SAIFULLAH BIN ROSDI', '010-0000-0001', '2024458796@student.uitm.edu.my',
     'pbkdf2-sha256$210000$rK0I6j2CRDX0YTfx74MykQ$mRDEvrUdUkeR8jhFEW/Uf6KR/bi3LhenSDLZtlp0xWk', 'ADMIN'),
    ('NUR FATIHAH BINTI ABDULLAH', '010-0000-0002', '2024809834@student.uitm.edu.my',
     'pbkdf2-sha256$210000$vNfZJNkDNz2SXsIZRbRqbQ$+szmNA/eB0BOGIg3WEHJIh/ll6Y2GM2zZWeBZzqn2CY', 'ADMIN'),
    ('MUHAMMAD AZANI BIN ZAKARIA', '010-0000-0003', '2024874326@student.uitm.edu.my',
     'pbkdf2-sha256$210000$EVm+0gsb1XeAZM4ZIOSJZA$KMnBSf8WfpjHJCHfOraoWV9tJQ9i+mqwEfuBb5hSoPA', 'ADMIN'),
    ('MOHAMAD NAJMUDDIN BIN MUSTAFA', '010-0000-0004', '2024821904@student.uitm.edu.my',
     'pbkdf2-sha256$210000$6muLJyK6P6SbgeJckLZx/g$5wVbSer37JpjK94AcyKxeIBL50unkeGmhKHW6ZP/uSk', 'ADMIN');

INSERT IGNORE INTO services
    (service_name, description, billing_unit, service_price, estimated_hours)
VALUES
    ('Wash and Fold', 'Everyday laundry washed, dried, and neatly folded.', 'KG', 6.50, 24),
    ('Wash and Iron', 'Laundry washed and ironed, ready to wear.', 'KG', 9.00, 36),
    ('Comforter Cleaning', 'Cleaning for comforters and blankets.', 'PCS', 25.00, 48);

-- Once this migration has been applied, keep it unchanged. Add future employee
-- records in a new migration (for example V3__add_employee_accounts.sql).
