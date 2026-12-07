package com.beruangemas.laundrymanagementsystem.dto;

import java.time.LocalDate;

public record CustomerRegistrationRequest(
        String fullName,
        String contactNumber,
        LocalDate dateOfBirth,
        String email,
        String password
) {
}
