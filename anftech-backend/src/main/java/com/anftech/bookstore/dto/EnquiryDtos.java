package com.anftech.bookstore.dto;

import com.anftech.bookstore.validator.SriLankanPhone;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/** Student information popup (Requirement 01). */
public final class EnquiryDtos {

    private EnquiryDtos() {}

    /*
     * The patterns accept "" so that an empty field reports only its @NotBlank message.
     * Non-empty values must be at least 2 characters and start with a letter (or digit for location).
     */
    public record StudentEnquiryRequest(
            @NotBlank(message = "Enter the student's name.")
            @Size(max = 100, message = "Name must be 100 characters or fewer.")
            @Pattern(regexp = "^$|^\\s*[\\p{L}\\p{M}][\\p{L}\\p{M} .'-]+$",
                    message = "Enter at least 2 characters using letters, spaces, dots, apostrophes or hyphens.")
            String studentName,

            @NotBlank(message = "Enter your town or location.")
            @Size(max = 100, message = "Location must be 100 characters or fewer.")
            @Pattern(regexp = "^$|^\\s*[\\p{L}\\p{M}0-9][\\p{L}\\p{M}0-9 .,'()-]+$",
                    message = "Enter at least 2 characters using letters, numbers, spaces or . , ' ( ) -")
            String location,

            @NotBlank(message = "Enter your WhatsApp number.")
            @SriLankanPhone
            String whatsappNumber) {}

    public enum Outcome { CREATED, UPDATED, ALREADY_REGISTERED }

    /**
     * duplicate = this WhatsApp number was already registered from another browser, nothing was stored.
     * visitorToken is returned only to the browser that owns the record (new or updated), never for a duplicate.
     */
    public record StudentEnquiryResult(Outcome outcome, boolean duplicate, String message, String visitorToken) {}

    public record StudentEnquiryDto(Long id, String studentName, String location, String whatsappNumber, Instant createdAt) {}
}
