package com.beruangemas.laundrymanagementsystem.service;

import com.beruangemas.laundrymanagementsystem.dao.UserDirectoryDAO;
import com.beruangemas.laundrymanagementsystem.dto.UserDirectoryResponse;

import java.sql.SQLException;
import java.util.List;

public class UserDirectoryService {
    private final UserDirectoryDAO userDirectoryDAO;

    public UserDirectoryService() {
        this(new UserDirectoryDAO());
    }

    UserDirectoryService(UserDirectoryDAO userDirectoryDAO) {
        this.userDirectoryDAO = userDirectoryDAO;
    }

    public List<UserDirectoryResponse> findAll() throws SQLException {
        return userDirectoryDAO.findAll();
    }
}
