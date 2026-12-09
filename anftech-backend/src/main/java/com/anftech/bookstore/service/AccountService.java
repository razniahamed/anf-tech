package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AccountDtos.AddressDto;
import com.anftech.bookstore.dto.AccountDtos.AddressRequest;
import com.anftech.bookstore.dto.AccountDtos.ChangePasswordRequest;
import com.anftech.bookstore.dto.AccountDtos.ProfileDto;
import com.anftech.bookstore.dto.AccountDtos.UpdateProfileRequest;
import com.anftech.bookstore.entity.CustomerAddress;
import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.repository.CustomerAddressRepository;
import com.anftech.bookstore.repository.UserRepository;
import com.anftech.bookstore.util.PhoneUtils;
import com.anftech.bookstore.util.TextUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Profile, default address and password for logged-in users (customers and admins). */
@Service
public class AccountService {

    private final UserRepository users;
    private final CustomerAddressRepository addresses;
    private final PasswordEncoder encoder;

    public AccountService(UserRepository users, CustomerAddressRepository addresses, PasswordEncoder encoder) {
        this.users = users;
        this.addresses = addresses;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public ProfileDto profile(Long userId) {
        User u = user(userId);
        return new ProfileDto(u.getFullName(), u.getEmail(), u.getPhone(), defaultAddress(userId));
    }

    @Transactional
    public ProfileDto updateProfile(Long userId, UpdateProfileRequest req) {
        User u = user(userId);
        u.setFullName(req.fullName().trim());
        u.setPhone(PhoneUtils.normalize(req.phone()));
        return new ProfileDto(u.getFullName(), u.getEmail(), u.getPhone(), defaultAddress(userId));
    }

    @Transactional
    public ProfileDto updateAddress(Long userId, AddressRequest req) {
        CustomerAddress a = addresses.findFirstByUser_IdAndDefaultAddressTrue(userId).orElseGet(() -> {
            CustomerAddress n = new CustomerAddress();
            n.setUser(users.getReferenceById(userId));
            n.setDefaultAddress(true);
            return n;
        });
        a.setRecipientName(req.recipientName().trim());
        a.setPhone(PhoneUtils.normalize(req.phone()));
        a.setAddressLine1(req.addressLine1().trim());
        a.setAddressLine2(TextUtils.trimToNull(req.addressLine2()));
        a.setCity(req.city().trim());
        a.setDistrict(req.district());
        addresses.save(a);
        return profile(userId);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        User u = user(userId);
        if (!encoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw ApiException.badRequest("Your current password is incorrect.");
        }
        if (!req.newPassword().equals(req.confirmPassword())) throw ApiException.badRequest("New passwords do not match.");
        u.setPasswordHash(encoder.encode(req.newPassword()));
    }

    @Transactional(readOnly = true)
    public AddressDto defaultAddress(Long userId) {
        return addresses.findFirstByUser_IdAndDefaultAddressTrue(userId)
                .map(a -> new AddressDto(a.getRecipientName(), a.getPhone(), a.getAddressLine1(), a.getAddressLine2(),
                        a.getCity(), a.getDistrict()))
                .orElse(null);
    }

    private User user(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
    }
}
