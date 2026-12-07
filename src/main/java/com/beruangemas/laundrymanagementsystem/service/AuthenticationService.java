package com.beruangemas.laundrymanagementsystem.service;

import com.beruangemas.laundrymanagementsystem.dao.AuthenticationDAO;
import com.beruangemas.laundrymanagementsystem.dto.AuthenticatedUserResponse;
import com.beruangemas.laundrymanagementsystem.model.LoginAccount;
import com.beruangemas.laundrymanagementsystem.security.PasswordHasher;

import java.security.GeneralSecurityException;
import java.sql.SQLException;
import java.util.Locale;
import java.util.Optional;

public class AuthenticationService {
    private final AuthenticationDAO authenticationDAO;

    public AuthenticationService() { this(new AuthenticationDAO()); }

    public AuthenticationService(AuthenticationDAO authenticationDAO) {
        this.authenticationDAO = authenticationDAO;
    }

    public Optional<AuthenticatedUserResponse> authenticate(String email, String password)
            throws SQLException, GeneralSecurityException {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        Optional<LoginAccount> accountResult = authenticationDAO.findByEmail(normalizedEmail);
        if (accountResult.isEmpty()) return Optional.empty();

        LoginAccount account = accountResult.get();
        if (!account.active() || !PasswordHasher.matches(password, account.passwordHash())) return Optional.empty();
        return Optional.of(new AuthenticatedUserResponse(
                account.fullName(), account.email(), account.role()));
    }
}
