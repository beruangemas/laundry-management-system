package com.beruangemas.laundrymanagementsystem.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record LaundryOrder(
        int orderId,
        String orderReference,
        int customerId,
        Integer employeeId,
        LocalDateTime orderDate,
        LocalDateTime dueAt,
        BigDecimal totalAmount,
        OrderStatus status,
        String notes
) {
}
