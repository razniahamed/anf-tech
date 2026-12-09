package com.anftech.bookstore.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/** Settings under the {@code app.*} prefix in application.yml. */
@ConfigurationProperties("app")
public record AppProperties(
        String uploadDir,
        List<String> corsAllowedOrigins,
        BootstrapAdmin bootstrapAdmin
) {
    public record BootstrapAdmin(String email, String password, String fullName) {}
}
