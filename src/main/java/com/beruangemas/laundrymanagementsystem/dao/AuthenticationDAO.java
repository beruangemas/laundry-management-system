package com.beruangemas.laundrymanagementsystem.dao;

import com.beruangemas.laundrymanagementsystem.config.DatabaseConnection;
import com.beruangemas.laundrymanagementsystem.model.LoginAccount;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;

public class AuthenticationDAO {
    private static final String FIND_BY_EMAIL = """
            SELECT account.full_name, account.email, account.password_hash,
                   account.role, account.is_active
            FROM (
                SELECT full_name, email, password_hash, role, is_active, 1 AS account_priority
                FROM employees
                UNION ALL
                SELECT full_name, email, password_hash, 'CUSTOMER' AS role, is_active, 2 AS account_priority
                FROM customers
            ) AS account
            WHERE LOWER(account.email) = LOWER(?)
            ORDER BY account.account_priority
            LIMIT 1
            """;

    public Optional<LoginAccount> findByEmail(String email) throws SQLException {
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(FIND_BY_EMAIL)) {
            statement.setString(1, email);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) return Optional.empty();
                return Optional.of(new LoginAccount(
                        result.getString("full_name"),
                        result.getString("email"),
                        result.getString("password_hash"),
                        result.getString("role").toLowerCase(java.util.Locale.ROOT),
                        result.getBoolean("is_active")
                ));
            }
        }
    }
}
