package com.beruangemas.laundrymanagementsystem.controller;

import com.beruangemas.laundrymanagementsystem.dto.LoginRequest;
import com.beruangemas.laundrymanagementsystem.http.JsonResponse;
import com.beruangemas.laundrymanagementsystem.service.AuthenticationService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.sql.SQLException;
import java.util.Map;
import java.util.regex.Pattern;

@WebServlet("/api/auth/login")
public class AuthenticationServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private AuthenticationService authenticationService;

    @Override public void init() { authenticationService = new AuthenticationService(); }

    @Override protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        final LoginRequest login;
        try {
            login = JSON.readValue(request.getInputStream(), LoginRequest.class);
        } catch (JsonProcessingException exception) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST, Map.of("message", "Invalid login request."));
            return;
        }

        if (login == null || login.email() == null || login.password() == null
                || !EMAIL.matcher(login.email().trim()).matches()
                || login.email().length() > 254 || login.password().isBlank() || login.password().length() > 200) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST, Map.of("message", "Enter a valid email and password."));
            return;
        }

        try {
            var user = authenticationService.authenticate(login.email(), login.password());
            if (user.isEmpty()) {
                JsonResponse.write(response, HttpServletResponse.SC_UNAUTHORIZED,
                        Map.of("message", "Email or password is incorrect."));
                return;
            }
            JsonResponse.write(response, HttpServletResponse.SC_OK, user.get());
        } catch (SQLException | GeneralSecurityException exception) {
            getServletContext().log("Could not authenticate account", exception);
            JsonResponse.write(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    Map.of("message", "Sign-in is temporarily unavailable."));
        }
    }
}
