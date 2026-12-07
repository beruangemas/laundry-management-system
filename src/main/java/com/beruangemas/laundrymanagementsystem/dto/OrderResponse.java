package com.beruangemas.laundrymanagementsystem.dto;

public record OrderResponse(
        String id,
        int locationId,
        String location,
        String customer,
        String service,
        double items,
        String stage,
        String due,
        double total,
        String paymentMethod,
        Double amountPaid
) {
}
