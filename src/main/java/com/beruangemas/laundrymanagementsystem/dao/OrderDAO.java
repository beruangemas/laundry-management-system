package com.beruangemas.laundrymanagementsystem.dao;

import com.beruangemas.laundrymanagementsystem.config.DatabaseConnection;
import com.beruangemas.laundrymanagementsystem.dto.OrderHistoryResponse;
import com.beruangemas.laundrymanagementsystem.dto.OrderResponse;
import com.beruangemas.laundrymanagementsystem.dto.CreateOrderRequest;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class OrderDAO {
    private static final Pattern SLOT_PATTERN = Pattern.compile("^(\\d{2}:\\d{2})\\s*[–-]\\s*(\\d{2}:\\d{2})$");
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

    public OrderResponse create(CreateOrderRequest request) throws SQLException {
        ValidatedOrder order = validate(request);
        String reference = "LMS-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        try (Connection connection = DatabaseConnection.getConnection()) {
            connection.setAutoCommit(false);
            try {
                int customerId = findCustomerId(connection, order.customerEmail());
                ServicePrice service = findService(connection, order.serviceId());
                int locationId = findDefaultLocationId(connection);

                BigDecimal base = service.price().multiply(BigDecimal.valueOf(order.quantity()));
                BigDecimal expressCharge = order.express() ? base.multiply(new BigDecimal("0.50")) : BigDecimal.ZERO;
                BigDecimal deliveryFee = order.handover().equals("DELIVERY") ? new BigDecimal("6.00") : BigDecimal.ZERO;
                BigDecimal subtotal = base.add(expressCharge);
                BigDecimal discount = order.promoCode() == null
                        ? BigDecimal.ZERO
                        : subtotal.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
                BigDecimal total = subtotal.add(deliveryFee).subtract(discount).setScale(2, RoundingMode.HALF_UP);
                int turnaroundHours = service.turnaroundHours() == null ? 36 : service.turnaroundHours();
                LocalDateTime scheduledAt = LocalDateTime.of(order.date(), order.slotStart());
                LocalDateTime now = LocalDateTime.now();
                LocalDateTime dueAt = scheduledAt.plusHours(turnaroundHours);
                String paymentMethod = switch (order.paymentMethod()) {
                    case "fpx" -> "BANK_TRANSFER";
                    case "card" -> "CARD";
                    case "tng" -> "E_WALLET";
                    default -> "CASH";
                };

                int orderId = insertOrder(connection, reference, customerId, locationId, now, dueAt, total,
                        paymentMethod, order, scheduledAt, deliveryFee, discount, turnaroundHours);
                insertOrderDetail(connection, orderId, service, order.quantity(), base);
                insertReceivedHistory(connection, orderId, now);
                if (!order.paymentMethod().equals("cash")) {
                    insertSimulatedPayment(connection, orderId, now, paymentMethod, total, reference);
                }

                connection.commit();
            } catch (SQLException | RuntimeException exception) {
                connection.rollback();
                throw exception;
            } finally {
                connection.setAutoCommit(true);
            }
        }
        return findAll().stream().filter(saved -> saved.id().equals(reference)).findFirst()
                .orElseThrow(() -> new SQLException("The order was saved but could not be reloaded."));
    }

    private static ValidatedOrder validate(CreateOrderRequest request) {
        if (request == null || request.customerEmail() == null || request.serviceId() == null
                || request.quantity() == null || request.express() == null || request.handoverMethod() == null
                || request.date() == null || request.slot() == null || request.paymentMethod() == null) {
            throw new IllegalArgumentException("Complete the required checkout fields.");
        }
        String email = request.customerEmail().trim().toLowerCase();
        if (email.isEmpty() || email.length() > 254 || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException("Sign in again before placing your order.");
        }
        int serviceId;
        try { serviceId = Integer.parseInt(request.serviceId()); }
        catch (NumberFormatException exception) { throw new IllegalArgumentException("Choose a valid laundry service."); }
        if (serviceId < 1 || request.quantity() < 1 || request.quantity() > 50) {
            throw new IllegalArgumentException("Quantity must be between 1 and 50.");
        }
        String handover = request.handoverMethod().trim().toUpperCase();
        if (!handover.equals("SHOP") && !handover.equals("DELIVERY")) {
            throw new IllegalArgumentException("Choose a valid pickup option.");
        }
        if (handover.equals("DELIVERY") && (request.address() == null || request.address().isBlank()
                || request.address().trim().length() > 500)) {
            throw new IllegalArgumentException("Enter a pickup address of 500 characters or fewer.");
        }
        LocalDate date;
        try { date = LocalDate.parse(request.date()); }
        catch (DateTimeParseException exception) { throw new IllegalArgumentException("Choose a valid drop-off date."); }
        if (date.isBefore(LocalDate.now())) throw new IllegalArgumentException("The selected date has already passed.");
        Matcher slot = SLOT_PATTERN.matcher(request.slot().trim());
        if (!slot.matches()) throw new IllegalArgumentException("Choose a valid time slot.");
        LocalTime slotStart;
        try {
            slotStart = LocalTime.parse(slot.group(1));
            if (!LocalTime.parse(slot.group(2)).isAfter(slotStart)) throw new IllegalArgumentException("Choose a valid time slot.");
        } catch (DateTimeParseException exception) { throw new IllegalArgumentException("Choose a valid time slot."); }
        if (date.equals(LocalDate.now()) && !LocalDateTime.of(date, slotStart).isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Choose a future time slot.");
        }
        String payment = request.paymentMethod().trim().toLowerCase();
        if (!List.of("fpx", "card", "tng", "cash").contains(payment)) {
            throw new IllegalArgumentException("Choose a valid payment method.");
        }
        String promo = request.promoCode() == null ? null : request.promoCode().trim().toUpperCase();
        if (promo != null && promo.isEmpty()) promo = null;
        if (promo != null && !promo.equals("FRESH10")) throw new IllegalArgumentException("The promo code is not valid.");
        String notes = request.notes() == null ? null : request.notes().trim();
        if (notes != null && notes.isEmpty()) notes = null;
        if (notes != null && notes.length() > 1000) throw new IllegalArgumentException("Notes must be 1000 characters or fewer.");
        return new ValidatedOrder(email, serviceId, request.quantity(), request.express(), handover, date,
                slotStart, request.slot().trim(), handover.equals("DELIVERY") ? request.address().trim() : null,
                promo, payment, notes);
    }

    private static int findCustomerId(Connection connection, String email) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT customer_id FROM customers WHERE LOWER(email) = ? AND is_active = TRUE")) {
            statement.setString(1, email);
            try (ResultSet result = statement.executeQuery()) {
                if (result.next()) return result.getInt(1);
            }
        }
        throw new IllegalArgumentException("Your customer account is unavailable. Sign in again and retry.");
    }

    private static ServicePrice findService(Connection connection, int serviceId) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT service_name, billing_unit, service_price, estimated_hours FROM services WHERE service_id = ? AND is_active = TRUE")) {
            statement.setInt(1, serviceId);
            try (ResultSet result = statement.executeQuery()) {
                if (result.next()) {
                    int hours = result.getInt("estimated_hours");
                    Integer turnaroundHours = result.wasNull() ? null : hours;
                    return new ServicePrice(result.getString("service_name"), result.getString("billing_unit"),
                            result.getBigDecimal("service_price"), turnaroundHours);
                }
            }
        }
        throw new IllegalArgumentException("That laundry service is no longer available. Refresh and choose another.");
    }

    private static int findDefaultLocationId(Connection connection) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT location_id FROM shop_locations WHERE is_active = TRUE ORDER BY (location_code = 'MAIN') DESC, location_id LIMIT 1");
             ResultSet result = statement.executeQuery()) {
            if (result.next()) return result.getInt(1);
        }
        throw new IllegalArgumentException("There is no active shop location available for this order.");
    }

    private static int insertOrder(Connection connection, String reference, int customerId, int locationId,
                                   LocalDateTime now, LocalDateTime dueAt, BigDecimal total, String paymentMethod,
                                   ValidatedOrder order, LocalDateTime scheduledAt, BigDecimal deliveryFee,
                                   BigDecimal discount, int turnaroundHours) throws SQLException {
        String sql = """
                INSERT INTO orders (location_id, order_reference, customer_id, order_date, due_at, total_amount,
                    status, payment_method, handover_method, scheduled_at, scheduled_slot, delivery_address,
                    is_express, delivery_fee, promo_code, promo_discount, turnaround_hours, notes, created_at)
                VALUES (?, ?, ?, ?, ?, ?, 'RECEIVED', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        try (PreparedStatement statement = connection.prepareStatement(sql, PreparedStatement.RETURN_GENERATED_KEYS)) {
            int index = 1;
            statement.setInt(index++, locationId);
            statement.setString(index++, reference);
            statement.setInt(index++, customerId);
            statement.setObject(index++, now);
            statement.setObject(index++, dueAt);
            statement.setBigDecimal(index++, total);
            statement.setString(index++, paymentMethod);
            statement.setString(index++, order.handover());
            statement.setObject(index++, scheduledAt);
            statement.setString(index++, order.slot());
            statement.setString(index++, order.address());
            statement.setBoolean(index++, order.express());
            statement.setBigDecimal(index++, deliveryFee);
            statement.setString(index++, order.promoCode());
            statement.setBigDecimal(index++, discount);
            statement.setInt(index++, turnaroundHours);
            statement.setString(index++, order.notes());
            statement.setObject(index, now);
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("The order was saved without a generated identifier.");
    }

    private static void insertOrderDetail(Connection connection, int orderId, ServicePrice service,
                                          int quantity, BigDecimal base) throws SQLException {
        String sql = """
                INSERT INTO order_details (order_id, service_id, service_name_at_order, billing_unit_at_order,
                    weight_kg, quantity_pcs, unit_price_at_order, total_price)
                VALUES (?, (SELECT service_id FROM services WHERE service_name = ?), ?, ?, ?, ?, ?, ?)
                """;
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, orderId);
            statement.setString(2, service.name());
            statement.setString(3, service.name());
            statement.setString(4, service.billingUnit());
            if (service.billingUnit().equals("KG")) {
                statement.setBigDecimal(5, BigDecimal.valueOf(quantity).setScale(3));
                statement.setNull(6, java.sql.Types.INTEGER);
            } else {
                statement.setNull(5, java.sql.Types.DECIMAL);
                statement.setInt(6, quantity);
            }
            statement.setBigDecimal(7, service.price());
            statement.setBigDecimal(8, base.setScale(2, RoundingMode.HALF_UP));
            statement.executeUpdate();
        }
    }

    private static void insertReceivedHistory(Connection connection, int orderId, LocalDateTime now) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "INSERT INTO order_status_history (order_id, previous_status, new_status, changed_at, change_note) VALUES (?, NULL, 'RECEIVED', ?, 'Order placed through demo checkout.')")) {
            statement.setInt(1, orderId);
            statement.setObject(2, now);
            statement.executeUpdate();
        }
    }

    private static void insertSimulatedPayment(Connection connection, int orderId, LocalDateTime now,
                                               String method, BigDecimal total, String reference) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "INSERT INTO payments (order_id, payment_date, payment_method, amount_paid, payment_reference) VALUES (?, ?, ?, ?, ?)")) {
            statement.setInt(1, orderId);
            statement.setObject(2, now);
            statement.setString(3, method);
            statement.setBigDecimal(4, total);
            statement.setString(5, "SIM-" + reference);
            statement.executeUpdate();
        }
    }

    private record ServicePrice(String name, String billingUnit, BigDecimal price, Integer turnaroundHours) { }
    private record ValidatedOrder(String customerEmail, int serviceId, int quantity, boolean express, String handover,
                                  LocalDate date, LocalTime slotStart, String slot, String address, String promoCode,
                                  String paymentMethod, String notes) { }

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
