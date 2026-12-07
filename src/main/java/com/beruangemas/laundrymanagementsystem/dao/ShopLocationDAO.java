package com.beruangemas.laundrymanagementsystem.dao;

import com.beruangemas.laundrymanagementsystem.config.DatabaseConnection;
import com.beruangemas.laundrymanagementsystem.dto.ShopLocationResponse;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class ShopLocationDAO {
    private static final String FIND_ALL = """
            SELECT location_id, location_code, location_name, address_line,
                   city, state, postcode, contact_number, is_active
            FROM shop_locations
            ORDER BY is_active DESC, location_name, location_id
            """;

    public List<ShopLocationResponse> findAll() throws SQLException {
        List<ShopLocationResponse> locations = new ArrayList<>();
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(FIND_ALL);
             ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                locations.add(new ShopLocationResponse(
                        result.getInt("location_id"),
                        result.getString("location_code"),
                        result.getString("location_name"),
                        result.getString("address_line"),
                        result.getString("city"),
                        result.getString("state"),
                        result.getString("postcode"),
                        result.getString("contact_number"),
                        result.getBoolean("is_active")
                ));
            }
        }
        return locations;
    }
}
