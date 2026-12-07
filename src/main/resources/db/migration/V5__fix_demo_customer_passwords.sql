USE laundry_db;

-- Local/demo only: make the documented customer demo password match the
-- application's PBKDF2-SHA256 password format. Never apply demo credentials
-- to a production database.
UPDATE customers
SET password_hash = CASE email
    WHEN 'aisyah.rahman@example.test' THEN
        'pbkdf2-sha256$210000$Ko2WXz9TxCzeU+vttcgV+g$T2we2kojxdnL16OBW/v4jFUf2N5oDl+vdVM3gqxCl5g'
    WHEN 'daniel.lim@example.test' THEN
        'pbkdf2-sha256$210000$WUnvPgSQJNJUOoFttgvTRw$ytN0mrXDhr7FtQzl4h57zcrn35GkvbBKJ37nEQoV0Jg'
END
WHERE email IN ('aisyah.rahman@example.test', 'daniel.lim@example.test');
