package com.anftech.bookstore.security;

import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** Reads the logged-in user from the security context. */
@Component
public class CurrentUser {

    private final UserRepository users;

    public CurrentUser(UserRepository users) {
        this.users = users;
    }

    public Optional<AppUserPrincipal> principal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getPrincipal() instanceof AppUserPrincipal p ? Optional.of(p) : Optional.empty();
    }

    public Optional<Long> id() {
        return principal().map(AppUserPrincipal::id);
    }

    public Long requireId() {
        return id().orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Please log in to continue."));
    }

    public User require() {
        return users.findById(requireId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Please log in to continue."));
    }

    /** Reference for audit columns (changed_by, created_by); null when anonymous. */
    public User referenceOrNull() {
        return id().map(users::getReferenceById).orElse(null);
    }
}
