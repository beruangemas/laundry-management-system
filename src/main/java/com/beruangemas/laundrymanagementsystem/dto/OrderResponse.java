package com.beruangemas.laundrymanagementsystem.dto;

import java.util.List;

public record OrderResponse(
        String id,
        int locationId,
        String location,
        String customer,
        String service,
        double items,
        String stage,
        String due,
        String createdAt,
        double total,
        String paymentMethod,
        String handoverMethod,
        String scheduledAt,
        String scheduledSlot,
        String deliveryAddress,
        boolean express,
        double deliveryFee,
        String promoCode,
        double promoDiscount,
        int turnaroundHours,
        Double amountPaid,
        String customerPhone,
        String notes,
        Double unitPrice,
        String paidAt,
        List<OrderHistoryResponse> history
) {
}
