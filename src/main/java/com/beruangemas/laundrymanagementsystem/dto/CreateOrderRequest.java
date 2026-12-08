package com.beruangemas.laundrymanagementsystem.dto;

public record CreateOrderRequest(
        String customerEmail,
        String serviceId,
        Integer quantity,
        Boolean express,
        String handoverMethod,
        String date,
        String slot,
        String address,
        String promoCode,
        String paymentMethod,
        String notes
) { }
