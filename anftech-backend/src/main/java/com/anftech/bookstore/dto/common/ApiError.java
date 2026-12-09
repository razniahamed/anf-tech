package com.anftech.bookstore.dto.common;

import java.time.Instant;
import java.util.List;

public record ApiError(
        Instant timestamp,
        int status,
        String code,
        String message,
        String path,
        List<FieldError> fieldErrors,
        Object details
) {
    public record FieldError(String field, String message) {}
}
