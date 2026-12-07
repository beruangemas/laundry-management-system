package com.laundry.model;

public record Order(
        String id,
        String customer,
        String service,
        int items,
        String stage,
        String due,
        double total,
        boolean express) {
}
