package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AdminDtos.AdminUserCreateRequest;
import com.anftech.bookstore.dto.AdminDtos.AdminUserDto;
import com.anftech.bookstore.dto.AdminDtos.AdminUserUpdateRequest;
import com.anftech.bookstore.dto.AdminDtos.CustomerDetail;
import com.anftech.bookstore.dto.AdminDtos.CustomerListItem;
import com.anftech.bookstore.dto.OrderDtos.OrderSummaryDto;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.entity.enums.RoleCode;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.OrderRepository;
import com.anftech.bookstore.repository.RoleRepository;
import com.anftech.bookstore.repository.UserRepository;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.util.PhoneUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/** Customers (view: staff; deactivate/reset: super admin) and admin accounts (super admin) – 06 §6.7–6.8. */
@Service
public class UserAdminService {

    private final UserRepository users;
    private final RoleRepository roles;
    private final OrderRepository orders;
    private final AccountService accounts;
    private final PasswordEncoder encoder;
    private final CurrentUser currentUser;

    public UserAdminService(UserRepository users, RoleRepository roles, OrderRepository orders, AccountService accounts,
                            PasswordEncoder encoder, CurrentUser currentUser) {
        this.users = users;
        this.roles = roles;
        this.orders = orders;
        this.accounts = accounts;
        this.encoder = encoder;
        this.currentUser = currentUser;
    }

    // ================================================================== customers

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
    public PageResponse<CustomerListItem> customers(String q, Boolean active, int page, int size) {
        String query = q == null || q.isBlank() ? null : q.trim();
        return PageResponse.of(users.searchCustomers(query, active,
                        PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Order.desc("createdAt")))),
                u -> new CustomerListItem(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(),
                        orders.countByUser_Id(u.getId()), orders.totalSpentByUser(u.getId()), u.getCreatedAt(), u.isActive()));
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
    public CustomerDetail customer(Long id) {
        User u = customerEntity(id);
        return new CustomerDetail(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.isActive(), u.getCreatedAt(),
                u.getLastLoginAt(), accounts.defaultAddress(id), orders.countByUser_Id(id), orders.totalSpentByUser(id));
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
    public PageResponse<OrderSummaryDto> customerOrders(Long id, int page, int size) {
        customerEntity(id);
        return PageResponse.of(orders.findByUser_IdOrderByCreatedAtDesc(id, PageRequest.of(Math.max(page, 0), Math.min(size, 50))),
                DtoMapper::summary);
    }

    /** Deactivated users are logged out on their next request by {@code ActiveUserFilter}. */
    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public CustomerDetail setCustomerActive(Long id, boolean active) {
        customerEntity(id).setActive(active);
        return customer(id);
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public void resetCustomerPassword(Long id, String newPassword) {
        User u = customerEntity(id);
        u.setPasswordHash(encoder.encode(newPassword));
        u.setFailedLoginAttempts(0);
        u.setLockedUntil(null);
    }

    // ================================================================== admin users

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<AdminUserDto> admins() {
        return users.findByRole_CodeInOrderByFullNameAsc(List.of(RoleCode.STAFF, RoleCode.SUPER_ADMIN)).stream()
                .map(UserAdminService::adminDto).toList();
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public AdminUserDto createAdmin(AdminUserCreateRequest req) {
        if (!req.role().isAdmin()) throw ApiException.badRequest("Role must be STAFF or SUPER_ADMIN.");
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) throw ApiException.duplicate("An account with this email already exists.");
        User u = new User();
        u.setRole(roles.findByCode(req.role()).orElseThrow());
        u.setFullName(req.fullName().trim());
        u.setEmail(email);
        u.setPhone(PhoneUtils.normalize(req.phone()));
        u.setPasswordHash(encoder.encode(req.password()));
        return adminDto(users.save(u));
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public AdminUserDto updateAdmin(Long id, AdminUserUpdateRequest req) {
        User u = adminEntity(id);
        u.setFullName(req.fullName().trim());
        u.setPhone(PhoneUtils.normalize(req.phone()));
        if (req.role() != null && req.role() != u.getRoleCode()) {
            if (!req.role().isAdmin()) throw ApiException.badRequest("Role must be STAFF or SUPER_ADMIN.");
            if (u.getRoleCode() == RoleCode.SUPER_ADMIN) guardLastSuperAdmin(u);
            u.setRole(roles.findByCode(req.role()).orElseThrow());
        }
        return adminDto(u);
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public AdminUserDto setAdminActive(Long id, boolean active) {
        User u = adminEntity(id);
        if (!active) {
            if (u.getId().equals(currentUser.requireId())) throw ApiException.businessRule("You can't deactivate your own account.");
            if (u.getRoleCode() == RoleCode.SUPER_ADMIN) guardLastSuperAdmin(u);
        }
        u.setActive(active);
        return adminDto(u);
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public void resetAdminPassword(Long id, String newPassword) {
        User u = adminEntity(id);
        u.setPasswordHash(encoder.encode(newPassword));
        u.setFailedLoginAttempts(0);
        u.setLockedUntil(null);
    }

    // ================================================================== helpers

    private void guardLastSuperAdmin(User u) {
        if (u.isActive() && users.countByRole_CodeAndActiveTrue(RoleCode.SUPER_ADMIN) <= 1) {
            throw ApiException.businessRule("At least one active Super Admin is required.");
        }
    }

    private User customerEntity(Long id) {
        return users.findById(id).filter(u -> u.getRoleCode() == RoleCode.CUSTOMER)
                .orElseThrow(() -> ApiException.notFound("Customer"));
    }

    private User adminEntity(Long id) {
        return users.findById(id).filter(u -> u.getRoleCode().isAdmin())
                .orElseThrow(() -> ApiException.notFound("Admin user"));
    }

    private static AdminUserDto adminDto(User u) {
        return new AdminUserDto(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRoleCode(), u.isActive(),
                u.getLastLoginAt(), u.getCreatedAt());
    }
}
