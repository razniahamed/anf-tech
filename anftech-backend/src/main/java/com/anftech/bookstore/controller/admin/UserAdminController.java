package com.anftech.bookstore.controller.admin;

import com.anftech.bookstore.dto.AccountDtos.ChangePasswordRequest;
import com.anftech.bookstore.dto.AccountDtos.NewPasswordRequest;
import com.anftech.bookstore.dto.AccountDtos.ProfileDto;
import com.anftech.bookstore.dto.AccountDtos.UpdateProfileRequest;
import com.anftech.bookstore.dto.AdminDtos.AdminUserCreateRequest;
import com.anftech.bookstore.dto.AdminDtos.AdminUserDto;
import com.anftech.bookstore.dto.AdminDtos.AdminUserUpdateRequest;
import com.anftech.bookstore.dto.AdminDtos.CustomerDetail;
import com.anftech.bookstore.dto.AdminDtos.CustomerListItem;
import com.anftech.bookstore.dto.AdminDtos.SettingDto;
import com.anftech.bookstore.dto.AdminDtos.StatusRequest;
import com.anftech.bookstore.dto.OrderDtos.OrderSummaryDto;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.service.AccountService;
import com.anftech.bookstore.service.SettingsService;
import com.anftech.bookstore.service.UserAdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/** Customers, admin users, own admin profile and website settings (06 §6.7–6.9). */
@RestController
@RequestMapping("/api/admin")
public class UserAdminController {

    private final UserAdminService users;
    private final AccountService accounts;
    private final SettingsService settings;
    private final CurrentUser currentUser;

    public UserAdminController(UserAdminService users, AccountService accounts, SettingsService settings, CurrentUser currentUser) {
        this.users = users;
        this.accounts = accounts;
        this.settings = settings;
        this.currentUser = currentUser;
    }

    // ---------------------------------------------------------------- customers
    @GetMapping("/customers")
    public PageResponse<CustomerListItem> customers(@RequestParam(required = false) String q,
                                                    @RequestParam(required = false) Boolean active,
                                                    @RequestParam(defaultValue = "0") int page,
                                                    @RequestParam(defaultValue = "20") int size) {
        return users.customers(q, active, page, size);
    }

    @GetMapping("/customers/{id}")
    public CustomerDetail customer(@PathVariable Long id) { return users.customer(id); }

    @GetMapping("/customers/{id}/orders")
    public PageResponse<OrderSummaryDto> customerOrders(@PathVariable Long id, @RequestParam(defaultValue = "0") int page,
                                                        @RequestParam(defaultValue = "10") int size) {
        return users.customerOrders(id, page, size);
    }

    @PatchMapping("/customers/{id}/status")
    public CustomerDetail customerStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return users.setCustomerActive(id, r.active()); }

    @PostMapping("/customers/{id}/reset-password")
    public ResponseEntity<Void> resetCustomer(@PathVariable Long id, @Valid @RequestBody NewPasswordRequest r) {
        users.resetCustomerPassword(id, r.newPassword());
        return ResponseEntity.noContent().build();
    }

    // ---------------------------------------------------------------- admin users (SA)
    @GetMapping("/users")
    public List<AdminUserDto> admins() { return users.admins(); }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminUserDto create(@Valid @RequestBody AdminUserCreateRequest r) { return users.createAdmin(r); }

    @PutMapping("/users/{id}")
    public AdminUserDto update(@PathVariable Long id, @Valid @RequestBody AdminUserUpdateRequest r) { return users.updateAdmin(id, r); }

    @PatchMapping("/users/{id}/status")
    public AdminUserDto adminStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return users.setAdminActive(id, r.active()); }

    @PostMapping("/users/{id}/reset-password")
    public ResponseEntity<Void> resetAdmin(@PathVariable Long id, @Valid @RequestBody NewPasswordRequest r) {
        users.resetAdminPassword(id, r.newPassword());
        return ResponseEntity.noContent().build();
    }

    // ---------------------------------------------------------------- own profile
    @GetMapping("/me")
    public ProfileDto me() { return accounts.profile(currentUser.requireId()); }

    @PutMapping("/me")
    public ProfileDto updateMe(@Valid @RequestBody UpdateProfileRequest r) { return accounts.updateProfile(currentUser.requireId(), r); }

    @PutMapping("/me/password")
    public ResponseEntity<Void> password(@Valid @RequestBody ChangePasswordRequest r) {
        accounts.changePassword(currentUser.requireId(), r);
        return ResponseEntity.noContent().build();
    }

    // ---------------------------------------------------------------- settings (SA)
    @GetMapping("/settings")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<SettingDto> settings() { return settings.all(); }

    @PutMapping("/settings")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<SettingDto> updateSettings(@RequestBody Map<String, String> values) { return settings.update(values); }

    @PostMapping("/settings/images/{key}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<SettingDto> settingImage(@PathVariable String key, @RequestPart("file") MultipartFile file) {
        return settings.uploadImage(key, file);
    }
}
