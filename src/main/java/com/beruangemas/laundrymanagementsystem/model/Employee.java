package com.beruangemas.laundrymanagementsystem.model;

import java.time.LocalDateTime;

public record Employee(
        int employeeId,
        String fullName,
        String contactNumber,
        String email,
        String passwordHash,
        EmployeeRole role,
        String profileImagePath,
        LocalDateTime joinedAt,
        boolean active
) {
}
