package com.beruangemas.laundrymanagementsystem.controller;

import com.beruangemas.laundrymanagementsystem.dto.CustomerRegistrationRequest;
import com.beruangemas.laundrymanagementsystem.service.CustomerService;
import com.beruangemas.laundrymanagementsystem.service.CustomerService.RegistrationResult;
import jakarta.servlet.ServletException;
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

@WebServlet("/register")
public class RegisterServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private CustomerService customerService;
    private boolean registrationEnabled;

    @Override
    public void init() {
        customerService = new CustomerService();
        registrationEnabled = Boolean.parseBoolean(
                System.getenv().getOrDefault("PUBLIC_REGISTRATION_ENABLED", "true"));
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!registrationEnabled) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        request.getRequestDispatcher("/WEB-INF/views/register.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!registrationEnabled) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        request.setCharacterEncoding("UTF-8");

        String fullName = trim(request.getParameter("name"));
        String contactNumber = trim(request.getParameter("contactNumber"));
        String dateOfBirthValue = trim(request.getParameter("dob"));
        String email = trim(request.getParameter("email")).toLowerCase(Locale.ROOT);
        String password = request.getParameter("password");

        if (fullName.isEmpty() || contactNumber.isEmpty() || dateOfBirthValue.isEmpty()
                || email.isEmpty() || password == null || password.isBlank()) {
            showError(request, response, "Complete all fields to create your account.");
            return;
        }

        if (fullName.length() > 120 || contactNumber.length() > 30 || email.length() > 254
                || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            showError(request, response, "Check the name, phone number, and email address.");
            return;
        }

        if (password.length() < 8 || password.length() > 200) {
            showError(request, response, "Use a password between 8 and 200 characters.");
            return;
        }

        final LocalDate dateOfBirth;
        try {
            dateOfBirth = LocalDate.parse(dateOfBirthValue);
            if (dateOfBirth.isAfter(LocalDate.now())) {
                showError(request, response, "Date of birth cannot be in the future.");
                return;
            }
        } catch (DateTimeParseException exception) {
            showError(request, response, "Enter a valid date of birth.");
            return;
        }

        try {
            CustomerRegistrationRequest registration = new CustomerRegistrationRequest(
                    fullName, contactNumber, dateOfBirth, email, password);
            RegistrationResult result = customerService.register(registration);
            switch (result) {
                case CREATED -> response.sendRedirect(request.getContextPath() + "/?registered=1");
                case EMAIL_ALREADY_REGISTERED -> showError(request, response,
                        "This email is already registered. Sign in or use another email.");
                case NOT_CREATED -> showError(request, response,
                        "Unable to create your account right now. Please try again.");
            }
        } catch (SQLException exception) {
            if ("23000".equals(exception.getSQLState())) {
                showError(request, response, "This email is already registered. Sign in or use another email.");
            } else {
                getServletContext().log("Could not register customer", exception);
                showError(request, response, "Unable to create your account right now. Please try again.");
            }
        } catch (GeneralSecurityException exception) {
            getServletContext().log("Could not hash customer password", exception);
            showError(request, response, "Unable to create your account right now. Please try again.");
        }
    }

    private void showError(HttpServletRequest request, HttpServletResponse response, String message)
            throws ServletException, IOException {
        request.setAttribute("errorMessage", message);
        request.getRequestDispatcher("/WEB-INF/views/register.jsp").forward(request, response);
    }

    private static String trim(String value) {
        return value == null ? "" : value.trim();
    }
}
