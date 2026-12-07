package com.beruangemas.laundrymanagementsystem.controller;

import com.beruangemas.laundrymanagementsystem.http.JsonResponse;
import com.beruangemas.laundrymanagementsystem.service.ShopLocationService;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

@WebServlet("/api/locations")
public class ShopLocationServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private ShopLocationService service;

    @Override public void init() { service = new ShopLocationService(); }

    @Override protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            JsonResponse.write(response, HttpServletResponse.SC_OK, service.findAll());
        } catch (SQLException exception) {
            getServletContext().log("Could not load shop locations", exception);
            JsonResponse.write(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    Map.of("message", "Could not load shop locations."));
        }
    }
}
