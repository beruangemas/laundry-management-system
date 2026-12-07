package com.beruangemas.laundrymanagementsystem.controller;

import com.beruangemas.laundrymanagementsystem.http.JsonResponse;
import com.beruangemas.laundrymanagementsystem.service.UserDirectoryService;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;

@WebServlet("/api/users")
public class UserDirectoryServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private UserDirectoryService userDirectoryService;

    @Override
    public void init() {
        userDirectoryService = new UserDirectoryService();
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        try {
            JsonResponse.write(response, HttpServletResponse.SC_OK, userDirectoryService.findAll());
        } catch (SQLException exception) {
            getServletContext().log("Could not load employee and customer directory", exception);
            JsonResponse.write(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    java.util.Map.of("message", "Could not load users."));
        }
    }
}
