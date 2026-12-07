package com.beruangemas.laundrymanagementsystem.controller;

import com.beruangemas.laundrymanagementsystem.service.OrderService;
import com.beruangemas.laundrymanagementsystem.http.JsonResponse;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;

@WebServlet("/api/orders")
public class OrderServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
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
}
