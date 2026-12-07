package com.beruangemas.laundrymanagementsystem.controller;

import com.beruangemas.laundrymanagementsystem.service.ServiceCatalogService;
import com.beruangemas.laundrymanagementsystem.http.JsonResponse;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;

@WebServlet("/api/services")
public class ServiceCatalogServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private ServiceCatalogService service;

    @Override public void init() { service = new ServiceCatalogService(); }

    @Override protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            JsonResponse.write(response, HttpServletResponse.SC_OK, service.findActive());
        } catch (SQLException exception) {
            getServletContext().log("Could not load service catalog", exception);
            JsonResponse.write(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    java.util.Map.of("message", "Could not load services."));
        }
    }
}
