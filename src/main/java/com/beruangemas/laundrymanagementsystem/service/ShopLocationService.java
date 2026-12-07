package com.beruangemas.laundrymanagementsystem.service;

import com.beruangemas.laundrymanagementsystem.dao.ShopLocationDAO;
import com.beruangemas.laundrymanagementsystem.dto.ShopLocationResponse;

import java.sql.SQLException;
import java.util.List;

public class ShopLocationService {
    private final ShopLocationDAO shopLocationDAO;

    public ShopLocationService() { this(new ShopLocationDAO()); }
    public ShopLocationService(ShopLocationDAO shopLocationDAO) { this.shopLocationDAO = shopLocationDAO; }

    public List<ShopLocationResponse> findAll() throws SQLException {
        return shopLocationDAO.findAll();
    }
}
