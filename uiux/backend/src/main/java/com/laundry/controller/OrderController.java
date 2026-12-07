package com.laundry.controller;

import com.laundry.model.Order;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "http://localhost:4200")
public class OrderController {

    private final List<Order> orders = List.of(
            new Order("LD-1042", "Aisyah Rahman", "Wash & Fold", 12, "washing", "2026-12-07", 36.0, false),
            new Order("LD-1043", "Hafiz Ismail", "Dry Clean", 3, "received", "2026-12-08", 48.0, false),
            new Order("LD-1044", "Mei Ling Tan", "Wash & Iron", 8, "ironing", "2026-12-06", 52.0, true));

    @GetMapping
    public List<Order> all() {
        return orders;
    }
}
