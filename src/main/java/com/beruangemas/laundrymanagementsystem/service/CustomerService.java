package com.beruangemas.laundrymanagementsystem.service;

import com.beruangemas.laundrymanagementsystem.dao.CustomerDAO;
import com.beruangemas.laundrymanagementsystem.dto.CustomerRegistrationRequest;
import com.beruangemas.laundrymanagementsystem.model.Customer;
import com.beruangemas.laundrymanagementsystem.security.PasswordHasher;

import java.security.GeneralSecurityException;
import java.sql.SQLException;

public class CustomerService {
    public enum RegistrationResult {
        CREATED,
        EMAIL_ALREADY_REGISTERED,
        NOT_CREATED
    }

    private final CustomerDAO customerDAO;

    public CustomerService() {
        this(new CustomerDAO());
    }

    CustomerService(CustomerDAO customerDAO) {
        this.customerDAO = customerDAO;
    }

    public RegistrationResult register(CustomerRegistrationRequest request)
            throws SQLException, GeneralSecurityException {
        if (customerDAO.isEmailRegistered(request.email())) {
            return RegistrationResult.EMAIL_ALREADY_REGISTERED;
        }

        String passwordHash = PasswordHasher.hash(request.password());
        Customer customer = new Customer(
                request.fullName(),
                request.contactNumber(),
                request.dateOfBirth(),
                request.email(),
                passwordHash
        );

        return customerDAO.registerCustomer(customer)
                ? RegistrationResult.CREATED
                : RegistrationResult.NOT_CREATED;
    }
}
