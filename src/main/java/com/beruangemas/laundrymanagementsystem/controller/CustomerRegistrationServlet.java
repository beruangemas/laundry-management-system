package com.beruangemas.laundrymanagementsystem.controller;

import com.beruangemas.laundrymanagementsystem.dto.AuthenticatedUserResponse;
import com.beruangemas.laundrymanagementsystem.dto.CustomerRegistrationRequest;
import com.beruangemas.laundrymanagementsystem.http.JsonResponse;
import com.beruangemas.laundrymanagementsystem.service.CustomerService;
import com.beruangemas.laundrymanagementsystem.service.CustomerService.RegistrationResult;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Locale;
import java.util.Map;

@WebServlet("/api/auth/register")
public class CustomerRegistrationServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private static final int MAX_REQUEST_BYTES = 16_384;
    private static final ObjectMapper JSON = new ObjectMapper();
    private CustomerService customerService;
    private boolean registrationEnabled;

    @Override
    public void init() {
        customerService = new CustomerService();
        registrationEnabled = Boolean.parseBoolean(
                System.getenv().getOrDefault("PUBLIC_REGISTRATION_ENABLED", "true"));
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!registrationEnabled) {
            JsonResponse.write(response, HttpServletResponse.SC_FORBIDDEN,
                    Map.of("message", "Public registration is currently disabled."));
            return;
        }

        request.setCharacterEncoding("UTF-8");
        byte[] body = request.getInputStream().readNBytes(MAX_REQUEST_BYTES + 1);
        if (body.length > MAX_REQUEST_BYTES) {
            JsonResponse.write(response, HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE,
                    Map.of("message", "Registration request is too large."));
            return;
        }

        final JsonNode json;
        try {
            json = JSON.readTree(body);
        } catch (JsonProcessingException exception) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                    Map.of("message", "Invalid registration request."));
            return;
        }
        if (json == null || !json.isObject()) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                    Map.of("message", "Invalid registration request."));
            return;
        }

        String fullName = text(json, "fullName").trim();
        String contactNumber = text(json, "contactNumber").trim();
        String dateOfBirthText = text(json, "dateOfBirth").trim();
        String email = text(json, "email").trim().toLowerCase(Locale.ROOT);
        String password = text(json, "password");
        if (fullName.isEmpty() || contactNumber.isEmpty() || dateOfBirthText.isEmpty()
                || email.isEmpty() || password.isBlank()) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                    Map.of("message", "Complete all fields to create your account."));
            return;
        }
        if (fullName.length() > 120 || contactNumber.length() > 30 || email.length() > 254
                || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                    Map.of("message", "Check the name, phone number, and email address."));
            return;
        }
        if (password.length() < 8 || password.length() > 200) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                    Map.of("message", "Use a password between 8 and 200 characters."));
            return;
        }

        final LocalDate dateOfBirth;
        try {
            dateOfBirth = LocalDate.parse(dateOfBirthText);
            if (dateOfBirth.isAfter(LocalDate.now())) {
                JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                        Map.of("message", "Date of birth cannot be in the future."));
                return;
            }
        } catch (DateTimeParseException exception) {
            JsonResponse.write(response, HttpServletResponse.SC_BAD_REQUEST,
                    Map.of("message", "Enter a valid date of birth."));
            return;
        }

        try {
            CustomerRegistrationRequest registration = new CustomerRegistrationRequest(
                    fullName, contactNumber, dateOfBirth, email, password);
            RegistrationResult result = customerService.register(registration);
            switch (result) {
                case CREATED -> JsonResponse.write(response, HttpServletResponse.SC_CREATED,
                        new AuthenticatedUserResponse(fullName, email, "customer"));
                case EMAIL_ALREADY_REGISTERED -> JsonResponse.write(response,
                        HttpServletResponse.SC_CONFLICT,
                        Map.of("message", "This email is already registered. Sign in or use another email."));
                case NOT_CREATED -> JsonResponse.write(response,
                        HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                        Map.of("message", "Unable to create your account right now. Please try again."));
            }
        } catch (SQLException exception) {
            if ("23000".equals(exception.getSQLState())) {
                JsonResponse.write(response, HttpServletResponse.SC_CONFLICT,
                        Map.of("message", "This email is already registered. Sign in or use another email."));
            } else {
                getServletContext().log("Could not register customer", exception);
                JsonResponse.write(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                        Map.of("message", "Unable to create your account right now. Please try again."));
            }
        } catch (GeneralSecurityException exception) {
            getServletContext().log("Could not hash customer password", exception);
            JsonResponse.write(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    Map.of("message", "Unable to create your account right now. Please try again."));
        }
    }

    private static String text(JsonNode json, String field) {
        JsonNode value = json.get(field);
        return value != null && value.isTextual() ? value.asText() : "";
    }
}
