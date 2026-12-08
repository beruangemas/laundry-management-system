package com.beruangemas.laundrymanagementsystem.dev;

import com.beruangemas.laundrymanagementsystem.dto.LoginRequest;
import com.beruangemas.laundrymanagementsystem.dto.CustomerRegistrationRequest;
import com.beruangemas.laundrymanagementsystem.dto.CreateOrderRequest;
import com.beruangemas.laundrymanagementsystem.service.AuthenticationService;
import com.beruangemas.laundrymanagementsystem.service.CustomerService;
import com.beruangemas.laundrymanagementsystem.service.OrderService;
import com.beruangemas.laundrymanagementsystem.service.ShopLocationService;
import com.beruangemas.laundrymanagementsystem.service.ServiceCatalogService;
import com.beruangemas.laundrymanagementsystem.service.UserDirectoryService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.security.GeneralSecurityException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.logging.Level;
import java.util.logging.Logger;

/** Local development API for machines without Tomcat. Bind only to loopback. */
public final class LocalApiServer {
    private static final Logger LOGGER = Logger.getLogger(LocalApiServer.class.getName());
    private static final ObjectMapper JSON = new ObjectMapper();

    private final AuthenticationService authentication = new AuthenticationService();
    private final CustomerService customers = new CustomerService();
    private final UserDirectoryService users = new UserDirectoryService();
    private final ServiceCatalogService services = new ServiceCatalogService();
    private final OrderService orders = new OrderService();
    private final ShopLocationService locations = new ShopLocationService();

    private LocalApiServer() { }

    public static void main(String[] args) throws IOException {
        int port = Integer.parseInt(System.getenv().getOrDefault("API_PORT", "8080"));
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        ExecutorService executor = Executors.newFixedThreadPool(8);
        LocalApiServer api = new LocalApiServer();
        server.setExecutor(executor);
        server.createContext("/", api::handle);
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            server.stop(1);
            executor.shutdownNow();
        }));
        server.start();
        System.out.println("Local Java API listening at http://127.0.0.1:" + port);
        System.out.println("Database: " + System.getenv().getOrDefault("DB_URL", "jdbc:mysql://localhost:3307/laundry_db"));
    }

    private void handle(HttpExchange exchange) throws IOException {
        String origin = exchange.getRequestHeaders().getFirst("Origin");
        if (isLoopbackOrigin(origin)) {
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", origin);
            exchange.getResponseHeaders().set("Vary", "Origin");
            exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
        }
        if ("OPTIONS".equals(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return;
        }

        String path = exchange.getRequestURI().getPath();
        String applicationContext = "/laundry-management-system";
        if (path.startsWith(applicationContext + "/")) {
            path = path.substring(applicationContext.length());
        }
        try {
            switch (path) {
                case "/api/auth/login" -> login(exchange);
                case "/api/auth/register" -> register(exchange);
                case "/api/users" -> get(exchange, users.findAll());
                case "/api/services" -> get(exchange, services.findActive());
                case "/api/locations" -> get(exchange, locations.findAll());
                case "/api/orders" -> orders(exchange);
                default -> write(exchange, 404, Map.of("message", "API route not found."));
            }
        } catch (SQLException exception) {
            LOGGER.log(Level.SEVERE, "Local API database request failed for " + path, exception);
            write(exchange, 500, Map.of("message", "Could not read the database."));
        } catch (GeneralSecurityException exception) {
            LOGGER.log(Level.SEVERE, "Local API authentication failed", exception);
            write(exchange, 500, Map.of("message", "Sign-in is temporarily unavailable."));
        } catch (IllegalArgumentException exception) {
            write(exchange, 400, Map.of("message", exception.getMessage()));
        }
    }

    private void orders(HttpExchange exchange) throws IOException, SQLException {
        if ("GET".equals(exchange.getRequestMethod())) {
            get(exchange, orders.findAll());
            return;
        }
        if (!"POST".equals(exchange.getRequestMethod())) {
            exchange.getResponseHeaders().set("Allow", "GET, POST");
            write(exchange, 405, Map.of("message", "Use GET or POST for orders."));
            return;
        }

        byte[] body = exchange.getRequestBody().readNBytes(16_385);
        if (body.length > 16_384) {
            write(exchange, 413, Map.of("message", "Checkout request is too large."));
            return;
        }
        final CreateOrderRequest request;
        try {
            request = JSON.readValue(body, CreateOrderRequest.class);
        } catch (JsonProcessingException exception) {
            write(exchange, 400, Map.of("message", "Invalid checkout request."));
            return;
        }
        write(exchange, 201, orders.create(request));
    }

    private static boolean isLoopbackOrigin(String origin) {
        if (origin == null) return false;
        try {
            java.net.URI uri = java.net.URI.create(origin);
            String host = uri.getHost();
            return "http".equalsIgnoreCase(uri.getScheme())
                    && ("localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host));
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    private void login(HttpExchange exchange) throws IOException, SQLException, GeneralSecurityException {
        if (!"POST".equals(exchange.getRequestMethod())) {
            exchange.getResponseHeaders().set("Allow", "POST");
            write(exchange, 405, Map.of("message", "Use POST for sign-in."));
            return;
        }
        byte[] body = exchange.getRequestBody().readNBytes(16_385);
        if (body.length > 16_384) {
            write(exchange, 413, Map.of("message", "Login request is too large."));
            return;
        }

        final LoginRequest request;
        try {
            request = JSON.readValue(body, LoginRequest.class);
        } catch (JsonProcessingException exception) {
            write(exchange, 400, Map.of("message", "Invalid login request."));
            return;
        }
        if (request == null || request.email() == null || request.password() == null) {
            write(exchange, 400, Map.of("message", "Email and password are required."));
            return;
        }
        var user = authentication.authenticate(request.email(), request.password());
        if (user.isEmpty()) {
            write(exchange, 401, Map.of("message", "Email or password is incorrect."));
            return;
        }
        write(exchange, 200, user.get());
    }

    private void register(HttpExchange exchange) throws IOException {
        if (!"POST".equals(exchange.getRequestMethod())) {
            exchange.getResponseHeaders().set("Allow", "POST");
            write(exchange, 405, Map.of("message", "Use POST to create an account."));
            return;
        }
        byte[] body = exchange.getRequestBody().readNBytes(16_385);
        if (body.length > 16_384) {
            write(exchange, 413, Map.of("message", "Registration request is too large."));
            return;
        }

        final JsonNode json;
        try {
            json = JSON.readTree(body);
        } catch (JsonProcessingException exception) {
            write(exchange, 400, Map.of("message", "Invalid registration request."));
            return;
        }
        if (json == null || !json.isObject()) {
            write(exchange, 400, Map.of("message", "Invalid registration request."));
            return;
        }

        String fullName = text(json, "fullName").trim();
        String contactNumber = text(json, "contactNumber").trim();
        String dateOfBirthText = text(json, "dateOfBirth").trim();
        String email = text(json, "email").trim().toLowerCase(Locale.ROOT);
        String password = text(json, "password");
        if (fullName.isEmpty() || contactNumber.isEmpty() || dateOfBirthText.isEmpty()
                || email.isEmpty() || password.isBlank()) {
            write(exchange, 400, Map.of("message", "Complete all fields to create your account."));
            return;
        }
        if (fullName.length() > 120 || contactNumber.length() > 30 || email.length() > 254
                || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            write(exchange, 400, Map.of("message", "Check the name, phone number, and email address."));
            return;
        }
        if (password.length() < 8 || password.length() > 200) {
            write(exchange, 400, Map.of("message", "Use a password between 8 and 200 characters."));
            return;
        }

        final LocalDate dateOfBirth;
        try {
            dateOfBirth = LocalDate.parse(dateOfBirthText);
            if (dateOfBirth.isAfter(LocalDate.now())) {
                write(exchange, 400, Map.of("message", "Date of birth cannot be in the future."));
                return;
            }
        } catch (DateTimeParseException exception) {
            write(exchange, 400, Map.of("message", "Enter a valid date of birth."));
            return;
        }

        try {
            var result = customers.register(new CustomerRegistrationRequest(
                    fullName, contactNumber, dateOfBirth, email, password));
            switch (result) {
                case CREATED -> write(exchange, 201,
                        Map.of("name", fullName, "email", email, "role", "customer"));
                case EMAIL_ALREADY_REGISTERED -> write(exchange, 409,
                        Map.of("message", "This email is already registered. Sign in or use another email."));
                case NOT_CREATED -> write(exchange, 500,
                        Map.of("message", "Unable to create your account right now. Please try again."));
            }
        } catch (SQLException exception) {
            if ("23000".equals(exception.getSQLState())) {
                write(exchange, 409,
                        Map.of("message", "This email is already registered. Sign in or use another email."));
            } else {
                LOGGER.log(Level.SEVERE, "Local API registration failed", exception);
                write(exchange, 500,
                        Map.of("message", "Unable to create your account right now. Please try again."));
            }
        } catch (GeneralSecurityException exception) {
            LOGGER.log(Level.SEVERE, "Local API could not hash customer password", exception);
            write(exchange, 500,
                    Map.of("message", "Unable to create your account right now. Please try again."));
        }
    }

    private static String text(JsonNode json, String field) {
        JsonNode value = json.get(field);
        return value != null && value.isTextual() ? value.asText() : "";
    }

    private static void get(HttpExchange exchange, Object body) throws IOException {
        if (!"GET".equals(exchange.getRequestMethod())) {
            exchange.getResponseHeaders().set("Allow", "GET");
            write(exchange, 405, Map.of("message", "Use GET for this endpoint."));
            return;
        }
        write(exchange, 200, body);
    }

    private static void write(HttpExchange exchange, int status, Object body) throws IOException {
        byte[] json = JSON.writeValueAsBytes(body);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.sendResponseHeaders(status, json.length);
        try (var output = exchange.getResponseBody()) {
            output.write(json);
        }
    }
}
