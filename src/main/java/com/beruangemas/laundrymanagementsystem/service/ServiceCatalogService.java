package com.beruangemas.laundrymanagementsystem.service;

import com.beruangemas.laundrymanagementsystem.dao.ServiceDAO;
import com.beruangemas.laundrymanagementsystem.dto.ServiceResponse;

import java.sql.SQLException;
import java.util.List;

public class ServiceCatalogService {
    private final ServiceDAO serviceDAO;

    public ServiceCatalogService() { this(new ServiceDAO()); }
    public ServiceCatalogService(ServiceDAO serviceDAO) { this.serviceDAO = serviceDAO; }
    public List<ServiceResponse> findActive() throws SQLException { return serviceDAO.findActive(); }
}
