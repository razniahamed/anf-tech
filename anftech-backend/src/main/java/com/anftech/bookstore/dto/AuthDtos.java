package com.anftech.bookstore.dto;

import com.anftech.bookstore.validator.SriLankanPhone;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public static final String PASSWORD_REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,64}$";
    public static final String PASSWORD_MESSAGE = "Use 8–64 characters with at least one letter and one number.";

    public record LoginRequest(
            @NotBlank(message = "Enter your email.") @Email(message = "Enter a valid email.") String email,
            @NotBlank(message = "Enter your password.") String password) {}

    public record RegisterRequest(
            @NotBlank(message = "Enter your name.") @Size(min = 2, max = 120) String fullName,
            @NotBlank(message = "Enter your email.") @Email(message = "Enter a valid email.") @Size(max = 160) String email,
            @NotBlank(message = "Enter your mobile number.") @SriLankanPhone String phone,
            @NotBlank @Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MESSAGE) String password,
            @NotBlank(message = "Confirm your password.") String confirmPassword) {}

    public record UserDto(Long id, String fullName, String email, String phone, String role) {}
}
