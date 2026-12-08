package com.beruangemas.laundrymanagementsystem.controller;

import com.beruangemas.laundrymanagementsystem.service.OrderService;
import com.beruangemas.laundrymanagementsystem.dto.CreateOrderRequest;
import com.beruangemas.laundrymanagementsystem.http.JsonResponse;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;

@WebServlet("/api/orders")
public class OrderServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private static final int MAX_REQUEST_BYTES = 16_384;
    private static final ObjectMapper JSON = new ObjectMapper();
    private OrderService service;

    @Override public void init() { service = new OrderService(); }

    @Override protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            JsonResponse.write(response, HttpServletResponse.SC_OK, service.findAll());
        } catch (SQLException exception) {
            getServletContext().log("Could not load orders", exception);
            JsonResponse.write(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    java.util.Map.of("message", "Could not load orders."));
        }
    }

    @Override protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        byte[] body = request.getInputStream().readNBytes(MAX_REQUEST_BYTES + 1);
        if (body.length > MAX_REQUEST_BYTES) {
            JsonResponse.write(response, HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE,
                    java.util.Map.of("message", "Checkout request is too large."));
            return;
        }

        final CreateOrderRequest order;
        try {
            order = JSON.readValue(body, CreateOrderRequest.class);
        } catch (JsonProcessingException exception) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                    java.util.Map.of("message", "Invalid checkout request."));
            return;
        }

        try {
            JsonResponse.write(response, HttpServletResponse.SC_CREATED, service.create(order));
        } catch (IllegalArgumentException exception) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                    java.util.Map.of("message", exception.getMessage()));
        } catch (SQLException exception) {
            getServletContext().log("Could not create checkout order", exception);
            JsonResponse.write(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    java.util.Map.of("message", "Could not place your order. Please try again."));
        }
    }
}
