package com.beruangemas.laundrymanagementsystem.dao;

import com.beruangemas.laundrymanagementsystem.config.DatabaseConnection;
import com.beruangemas.laundrymanagementsystem.dto.UserDirectoryResponse;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class UserDirectoryDAO {
    private static final String FIND_ALL = """
            SELECT directory.id, directory.name, directory.email, directory.role,
                   directory.status, directory.joined, directory.orders
            FROM (
                SELECT CONCAT('employee-', e.employee_id) AS id,
                       e.full_name AS name,
                       e.email,
                       LOWER(e.role) AS role,
                       IF(e.is_active, 'active', 'inactive') AS status,
                       DATE_FORMAT(e.joined_at, '%Y-%m-%d') AS joined,
                       (SELECT COUNT(*) FROM orders o WHERE o.employee_id = e.employee_id) AS orders
                FROM employees e

                UNION ALL

                SELECT CONCAT('customer-', c.customer_id) AS id,
                       c.full_name AS name,
                       c.email,
                       'customer' AS role,
                       IF(c.is_active, 'active', 'inactive') AS status,
                       DATE_FORMAT(c.joined_at, '%Y-%m-%d') AS joined,
                       (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id) AS orders
                FROM customers c
            ) AS directory
            ORDER BY directory.name
            """;

    public List<UserDirectoryResponse> findAll() throws SQLException {
        List<UserDirectoryResponse> users = new ArrayList<>();
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(FIND_ALL);
             ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                users.add(new UserDirectoryResponse(
                        result.getString("id"),
                        result.getString("name"),
                        result.getString("email"),
                        result.getString("role"),
                        result.getString("status"),
                        result.getString("joined"),
                        result.getInt("orders")
                ));
            }
        }
        return users;
    }
}
