package com.beruangemas.laundrymanagementsystem.dao;

import com.beruangemas.laundrymanagementsystem.config.DatabaseConnection;
import com.beruangemas.laundrymanagementsystem.dto.ServiceResponse;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class ServiceDAO {
    private static final String FIND_ACTIVE = """
            SELECT service_id, service_name, description, billing_unit, service_price, estimated_hours
            FROM services
            WHERE is_active = TRUE
            ORDER BY service_name
            """;

    public List<ServiceResponse> findActive() throws SQLException {
        List<ServiceResponse> services = new ArrayList<>();
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(FIND_ACTIVE);
             ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                String billingUnit = result.getString("billing_unit");
                int estimatedHours = result.getInt("estimated_hours");
                Integer hours = result.wasNull() ? null : estimatedHours;
                services.add(new ServiceResponse(
                        Integer.toString(result.getInt("service_id")),
                        result.getString("service_name"),
                        result.getString("description"),
                        billingUnit.equals("KG") ? "per kg" : "per piece",
                        billingUnit.equals("KG") ? "kg" : "pieces",
                        result.getBigDecimal("service_price").doubleValue(),
                        hours == null ? "Not specified" : hours + " hours"
                ));
            }
        }
        return services;
    }
}
