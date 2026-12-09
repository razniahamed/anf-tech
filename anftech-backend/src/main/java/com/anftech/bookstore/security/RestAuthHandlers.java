package com.anftech.bookstore.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.stereotype.Component;

import java.io.IOException;

/** JSON 401 / 403 responses instead of redirects or HTML error pages. */
@Component
public class RestAuthHandlers implements AuthenticationEntryPoint, AccessDeniedHandler {

    @Override
    public void commence(HttpServletRequest req, HttpServletResponse res, AuthenticationException ex) throws IOException {
        JsonErrorWriter.write(req, res, 401, "UNAUTHENTICATED", "Please log in to continue.");
    }

    @Override
    public void handle(HttpServletRequest req, HttpServletResponse res, AccessDeniedException ex) throws IOException {
        if (ex instanceof CsrfException) {
            JsonErrorWriter.write(req, res, 403, "CSRF_INVALID", "Your session expired. Please refresh the page and try again.");
        } else {
            JsonErrorWriter.write(req, res, 403, "FORBIDDEN", "You don't have permission to do that.");
        }
    }
}
