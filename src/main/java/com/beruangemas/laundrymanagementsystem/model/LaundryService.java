package com.beruangemas.laundrymanagementsystem.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record LaundryService(
        int serviceId,
        String serviceName,
        String description,
        BillingUnit billingUnit,
        BigDecimal servicePrice,
        Integer estimatedHours,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
