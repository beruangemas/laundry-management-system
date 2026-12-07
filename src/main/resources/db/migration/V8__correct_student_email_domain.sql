-- Correct previously seeded student employee/customer addresses.
-- Fresh installs already receive the corrected domain from V2/db_laundry.sql.
UPDATE employees
SET email = REPLACE(email, '@student.uim.edu.my', '@student.uitm.edu.my')
WHERE email LIKE '%@student.uim.edu.my';

UPDATE customers
SET email = REPLACE(email, '@student.uim.edu.my', '@student.uitm.edu.my')
WHERE email LIKE '%@student.uim.edu.my';
