package com.beruangemas.laundrymanagementsystem.dto;

public record ShopLocationResponse(
        int id,
        String code,
        String name,
        String addressLine,
        String city,
        String state,
        String postcode,
        String contactNumber,
        boolean active
) {
}
