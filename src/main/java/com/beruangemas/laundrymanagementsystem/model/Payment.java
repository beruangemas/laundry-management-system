package com.beruangemas.laundrymanagementsystem.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record Payment(
        int paymentId,
        int orderId,
        LocalDateTime paymentDate,
        PaymentMethod paymentMethod,
        BigDecimal amountPaid,
        String paymentReference,
        Integer recordedByEmployeeId
) {
}
