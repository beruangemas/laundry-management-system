package com.beruangemas.laundrymanagementsystem.dao;

import com.beruangemas.laundrymanagementsystem.config.DatabaseConnection;
import com.beruangemas.laundrymanagementsystem.dto.OrderHistoryResponse;
import com.beruangemas.laundrymanagementsystem.dto.OrderResponse;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class OrderDAO {
    private static final String FIND_ALL = """
            SELECT o.order_reference, o.location_id, l.location_name,
                   c.full_name AS customer_name, c.contact_number AS customer_phone,
                   COALESCE(GROUP_CONCAT(DISTINCT d.service_name_at_order ORDER BY d.service_name_at_order SEPARATOR ', '), 'No service') AS services,
                   COALESCE(SUM(CASE WHEN d.billing_unit_at_order = 'KG' THEN d.weight_kg ELSE d.quantity_pcs END), 0) AS measured_quantity,
                   MAX(d.unit_price_at_order) AS unit_price,
                   o.status, DATE_FORMAT(o.due_at, '%Y-%m-%d') AS due_date,
                   DATE_FORMAT(o.created_at, '%Y-%m-%dT%H:%i:%s') AS created_at, o.total_amount,
                   o.payment_method, o.handover_method,
                   DATE_FORMAT(o.scheduled_at, '%Y-%m-%dT%H:%i:%s') AS scheduled_at,
                   o.scheduled_slot, o.delivery_address, o.is_express, o.delivery_fee,
                   o.promo_code, o.promo_discount, o.turnaround_hours,
                   MAX(p.amount_paid) AS amount_paid,
                   DATE_FORMAT(MAX(p.payment_date), '%Y-%m-%dT%H:%i:%s') AS paid_at, o.notes
            FROM orders o
            JOIN shop_locations l ON l.location_id = o.location_id
            JOIN customers c ON c.customer_id = o.customer_id
            LEFT JOIN order_details d ON d.order_id = o.order_id
            LEFT JOIN payments p ON p.order_id = o.order_id
            GROUP BY o.order_id, o.order_reference, o.location_id, l.location_name,
                     c.full_name, c.contact_number, o.status, o.due_at, o.created_at, o.total_amount, o.notes,
                     o.payment_method, o.handover_method, o.scheduled_at, o.scheduled_slot,
                     o.delivery_address, o.is_express, o.delivery_fee, o.promo_code,
                     o.promo_discount, o.turnaround_hours
            ORDER BY o.order_date DESC, o.order_id DESC
            """;

    private static final String FIND_HISTORY = """
            SELECT o.order_reference, h.new_status, h.changed_at, h.change_note
            FROM order_status_history h
            JOIN orders o ON o.order_id = h.order_id
            ORDER BY o.order_reference, h.changed_at DESC, h.history_id DESC
            """;

    public List<OrderResponse> findAll() throws SQLException {
        List<OrderResponse> orders = new ArrayList<>();
        try (Connection connection = DatabaseConnection.getConnection()) {
            Map<String, List<OrderHistoryResponse>> historyByOrder = findHistory(connection);
            try (PreparedStatement statement = connection.prepareStatement(FIND_ALL);
                 ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    String orderReference = result.getString("order_reference");
                    String status = result.getString("status");
                    java.math.BigDecimal amountPaid = result.getBigDecimal("amount_paid");
                    java.math.BigDecimal unitPrice = result.getBigDecimal("unit_price");
                    orders.add(new OrderResponse(
                            orderReference,
                            result.getInt("location_id"),
                            result.getString("location_name"),
                            result.getString("customer_name"),
                            result.getString("services"),
                            result.getDouble("measured_quantity"),
                            toFrontendStage(status),
                            result.getString("due_date"),
                            result.getString("created_at"),
                            result.getBigDecimal("total_amount").doubleValue(),
                            result.getString("payment_method"),
                            result.getString("handover_method"),
                            result.getString("scheduled_at"),
                            result.getString("scheduled_slot"),
                            result.getString("delivery_address"),
                            result.getBoolean("is_express"),
                            result.getBigDecimal("delivery_fee").doubleValue(),
                            result.getString("promo_code"),
                            result.getBigDecimal("promo_discount").doubleValue(),
                            result.getInt("turnaround_hours"),
                            amountPaid == null ? null : amountPaid.doubleValue(),
                            result.getString("customer_phone"),
                            result.getString("notes"),
                            unitPrice == null ? null : unitPrice.doubleValue(),
                            result.getString("paid_at"),
                            historyByOrder.getOrDefault(orderReference, List.of())
                    ));
                }
            }
        }
        return orders;
    }

    private static Map<String, List<OrderHistoryResponse>> findHistory(Connection connection) throws SQLException {
        Map<String, List<OrderHistoryResponse>> historyByOrder = new HashMap<>();
        try (PreparedStatement statement = connection.prepareStatement(FIND_HISTORY);
             ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                String key = toFrontendStage(result.getString("new_status"));
                String label = switch (key) {
                    case "ready" -> "Ready for pickup";
                    case "collected" -> "Collected";
                    case "cancelled" -> "Cancelled";
                    case "washing" -> "Washing started";
                    case "drying" -> "Drying started";
                    case "ironing" -> "Ironing started";
                    default -> "Order received";
                };
                String at = result.getString("changed_at");
                if (at != null) at = at.replace(' ', 'T');
                historyByOrder.computeIfAbsent(result.getString("order_reference"), ignored -> new ArrayList<>())
                        .add(new OrderHistoryResponse(key, label, at, result.getString("change_note")));
            }
        }
        return historyByOrder;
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
