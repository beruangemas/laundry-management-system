package com.beruangemas.laundrymanagementsystem.dto;

public record ServiceResponse(
        String id,
        String name,
        String desc,
        String unit,
        String unitLabel,
        double price,
        String turnaround
) {
}
