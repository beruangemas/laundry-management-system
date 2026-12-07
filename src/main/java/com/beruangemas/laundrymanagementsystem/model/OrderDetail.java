package com.beruangemas.laundrymanagementsystem.model;

import java.math.BigDecimal;

public record OrderDetail(
        int orderDetailsId,
        int orderId,
        int serviceId,
        String serviceNameAtOrder,
        BillingUnit billingUnitAtOrder,
        BigDecimal weightKg,
        Integer quantityPcs,
        BigDecimal unitPriceAtOrder,
        BigDecimal totalPrice
) {
}
