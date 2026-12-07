package com.beruangemas.laundrymanagementsystem.dao;

import com.beruangemas.laundrymanagementsystem.config.DatabaseConnection;
import com.beruangemas.laundrymanagementsystem.model.Customer;

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class CustomerDAO {
    public boolean isEmailRegistered(String email) throws SQLException {
        String sql = "SELECT 1 FROM customers WHERE email = ? LIMIT 1";

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, email);
            try (ResultSet result = statement.executeQuery()) {
                return result.next();
            }
        }
    }

    public boolean registerCustomer(Customer customer) throws SQLException {
        String sql = "INSERT INTO customers "
                + "(full_name, contact_number, date_of_birth, email, password_hash) "
                + "VALUES (?, ?, ?, ?, ?)";

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, customer.getFullName());
            statement.setString(2, customer.getContactNumber());
            statement.setDate(3, Date.valueOf(customer.getDateOfBirth()));
            statement.setString(4, customer.getEmail());
            statement.setString(5, customer.getPasswordHash());
            return statement.executeUpdate() == 1;
        }
    }
}
