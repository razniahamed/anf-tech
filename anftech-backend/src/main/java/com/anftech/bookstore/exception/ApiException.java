package com.anftech.bookstore.exception;

import org.springframework.http.HttpStatus;

/**
 * Single exception type for every expected business error. The {@link GlobalExceptionHandler}
 * turns it into the JSON error body described in the API spec (06 §1.4).
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;
    private final transient Object details;

    public ApiException(HttpStatus status, String code, String message, Object details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }

    public ApiException(HttpStatus status, String code, String message) {
        this(status, code, message, null);
    }

    public HttpStatus getStatus() { return status; }
    public String getCode() { return code; }
    public Object getDetails() { return details; }

    public static ApiException notFound(String what) {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", what + " was not found.");
    }

    public static ApiException duplicate(String message) {
        return new ApiException(HttpStatus.CONFLICT, "DUPLICATE", message);
    }

    public static ApiException inUse(String message) {
        return new ApiException(HttpStatus.CONFLICT, "IN_USE", message);
    }

    public static ApiException insufficientStock(String message, Object details) {
        return new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK", message, details);
    }

    public static ApiException stale() {
        return new ApiException(HttpStatus.CONFLICT, "STALE_DATA",
                "Someone else changed this record. Reload the page and try again.");
    }

    public static ApiException businessRule(String message) {
        return new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "BUSINESS_RULE", message);
    }

    public static ApiException badRequest(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", message);
    }
}
