package com.beruangemas.laundrymanagementsystem.service;

import com.beruangemas.laundrymanagementsystem.dao.OrderDAO;
import com.beruangemas.laundrymanagementsystem.dto.OrderResponse;
import com.beruangemas.laundrymanagementsystem.dto.CreateOrderRequest;

import java.sql.SQLException;
import java.util.List;

public class OrderService {
    private final OrderDAO orderDAO;

    public OrderService() { this(new OrderDAO()); }
    public OrderService(OrderDAO orderDAO) { this.orderDAO = orderDAO; }
    public List<OrderResponse> findAll() throws SQLException { return orderDAO.findAll(); }
    public OrderResponse create(CreateOrderRequest request) throws SQLException { return orderDAO.create(request); }
}
