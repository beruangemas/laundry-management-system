package com.beruangemas.laundrymanagementsystem.dev;

import com.beruangemas.laundrymanagementsystem.dto.LoginRequest;
import com.beruangemas.laundrymanagementsystem.service.AuthenticationService;
import com.beruangemas.laundrymanagementsystem.service.OrderService;
import com.beruangemas.laundrymanagementsystem.service.ShopLocationService;
import com.beruangemas.laundrymanagementsystem.service.ServiceCatalogService;
import com.beruangemas.laundrymanagementsystem.service.UserDirectoryService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.security.GeneralSecurityException;
import java.sql.SQLException;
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
                case "/api/users" -> get(exchange, users.findAll());
                case "/api/services" -> get(exchange, services.findActive());
                case "/api/locations" -> get(exchange, locations.findAll());
                case "/api/orders" -> get(exchange, orders.findAll());
                default -> write(exchange, 404, Map.of("message", "API route not found."));
            }
        } catch (SQLException exception) {
            LOGGER.log(Level.SEVERE, "Local API database request failed for " + path, exception);
            write(exchange, 500, Map.of("message", "Could not read the database."));
        } catch (GeneralSecurityException exception) {
            LOGGER.log(Level.SEVERE, "Local API authentication failed", exception);
            write(exchange, 500, Map.of("message", "Sign-in is temporarily unavailable."));
        }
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
