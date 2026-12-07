package com.beruangemas.laundrymanagementsystem.dao;

import com.beruangemas.laundrymanagementsystem.config.DatabaseConnection;
import com.beruangemas.laundrymanagementsystem.dto.OrderResponse;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class OrderDAO {
    private static final String FIND_ALL = """
            SELECT o.order_reference, o.location_id, l.location_name,
                   c.full_name AS customer_name,
                   COALESCE(GROUP_CONCAT(DISTINCT d.service_name_at_order ORDER BY d.service_name_at_order SEPARATOR ', '), 'No service') AS services,
                   COALESCE(SUM(CASE WHEN d.billing_unit_at_order = 'KG' THEN d.weight_kg ELSE d.quantity_pcs END), 0) AS measured_quantity,
                   o.status, DATE_FORMAT(o.due_at, '%Y-%m-%d') AS due_date, o.total_amount,
                   MAX(o.payment_method) AS payment_method, MAX(p.amount_paid) AS amount_paid
            FROM orders o
            JOIN shop_locations l ON l.location_id = o.location_id
            JOIN customers c ON c.customer_id = o.customer_id
            LEFT JOIN order_details d ON d.order_id = o.order_id
            LEFT JOIN payments p ON p.order_id = o.order_id
            GROUP BY o.order_id, o.order_reference, o.location_id, l.location_name,
                     c.full_name, o.status, o.due_at, o.total_amount
            ORDER BY o.order_date DESC, o.order_id DESC
            """;

    public List<OrderResponse> findAll() throws SQLException {
        List<OrderResponse> orders = new ArrayList<>();
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(FIND_ALL);
             ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                String status = result.getString("status");
                java.math.BigDecimal amountPaid = result.getBigDecimal("amount_paid");
                orders.add(new OrderResponse(
                        result.getString("order_reference"),
                        result.getInt("location_id"),
                        result.getString("location_name"),
                        result.getString("customer_name"),
                        result.getString("services"),
                        result.getDouble("measured_quantity"),
                        toFrontendStage(status),
                        result.getString("due_date"),
                        result.getBigDecimal("total_amount").doubleValue(),
                        result.getString("payment_method"),
                        amountPaid == null ? null : amountPaid.doubleValue()
                ));
            }
        }
        return orders;
    }

    private static String toFrontendStage(String status) {
        return switch (status) {
            case "READY_FOR_PICKUP" -> "ready";
            case "COLLECTED" -> "collected";
            case "CANCELLED" -> "cancelled";
            case "WASHING" -> "washing";
            case "DRYING" -> "drying";
            case "IRONING" -> "ironing";
            default -> "received";
        };
    }
}
