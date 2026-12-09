package com.anftech.bookstore.dto;

import com.anftech.bookstore.validator.District;
import com.anftech.bookstore.validator.SriLankanPhone;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Registered-customer account (06 §5.3). */
public final class AccountDtos {

    private AccountDtos() {}

    public record AddressDto(String recipientName, String phone, String addressLine1, String addressLine2,
                             String city, String district) {}

    public record ProfileDto(String fullName, String email, String phone, AddressDto defaultAddress) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @SriLankanPhone String phone) {}

    public record AddressRequest(
            @NotBlank @Size(max = 120) String recipientName,
            @NotBlank @SriLankanPhone String phone,
            @NotBlank @Size(max = 200) String addressLine1,
            @Size(max = 200) String addressLine2,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @District String district) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Pattern(regexp = AuthDtos.PASSWORD_REGEX, message = AuthDtos.PASSWORD_MESSAGE) String newPassword,
            @NotBlank String confirmPassword) {}

    public record NewPasswordRequest(
            @NotBlank @Pattern(regexp = AuthDtos.PASSWORD_REGEX, message = AuthDtos.PASSWORD_MESSAGE) String newPassword) {}
}
