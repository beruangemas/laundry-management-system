package com.beruangemas.laundrymanagementsystem.model;

import java.time.LocalDateTime;

public record OrderStatusHistory(
        int historyId,
        int orderId,
        OrderStatus previousStatus,
        OrderStatus newStatus,
        LocalDateTime changedAt,
        Integer changedByEmployeeId,
        String changeNote
) {
}
