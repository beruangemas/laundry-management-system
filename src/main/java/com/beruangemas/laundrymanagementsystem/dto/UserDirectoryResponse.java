package com.beruangemas.laundrymanagementsystem.dto;

public record UserDirectoryResponse(
        String id,
        String name,
        String email,
        String role,
        String status,
        String joined,
        int orders
) {
}
