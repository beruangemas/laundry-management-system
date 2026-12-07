package com.beruangemas.laundrymanagementsystem.filter;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;

import java.io.IOException;

public class SpaFallbackFilter implements Filter {
    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        String path = httpRequest.getRequestURI().substring(httpRequest.getContextPath().length());

        if (path.equals("/") || path.equals("/api") || path.startsWith("/api/")
                || path.startsWith("/WEB-INF/") || path.startsWith("/META-INF/")
                || hasFileExtension(path)) {
            chain.doFilter(request, response);
            return;
        }

        request.getRequestDispatcher("/index.html").forward(request, response);
    }

    private boolean hasFileExtension(String path) {
        int lastSlash = path.lastIndexOf('/');
        return path.lastIndexOf('.') > lastSlash;
    }
}
