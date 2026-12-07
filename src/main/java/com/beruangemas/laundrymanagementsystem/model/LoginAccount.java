package com.beruangemas.laundrymanagementsystem.model;

public record LoginAccount(String fullName, String email, String passwordHash, String role, boolean active) {
}
