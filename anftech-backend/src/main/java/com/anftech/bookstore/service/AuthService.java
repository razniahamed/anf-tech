package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AuthDtos.LoginRequest;
import com.anftech.bookstore.dto.AuthDtos.RegisterRequest;
import com.anftech.bookstore.dto.AuthDtos.UserDto;
import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.entity.enums.RoleCode;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.RoleRepository;
import com.anftech.bookstore.repository.UserRepository;
import com.anftech.bookstore.security.AppUserPrincipal;
import com.anftech.bookstore.util.PhoneUtils;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;

/**
 * Login, logout and registration with HttpSession. Locks an account for 15 minutes after
 * 5 failed attempts (NFR-05) and changes the session id on login (fixation protection).
 */
@Service
public class AuthService {

    private static final int MAX_FAILURES = 5;
    private static final Duration LOCK_TIME = Duration.ofMinutes(15);

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    private final SecurityContextRepository contextRepository;

    public AuthService(UserRepository users, RoleRepository roles, PasswordEncoder encoder,
                       SecurityContextRepository contextRepository) {
        this.users = users;
        this.roles = roles;
        this.encoder = encoder;
        this.contextRepository = contextRepository;
        this.dummyHash = encoder.encode("not-a-real-password-1");
    }

    private final String dummyHash;

    @Transactional(noRollbackFor = ApiException.class)
    public UserDto login(LoginRequest req, boolean adminOnly, HttpServletRequest request, HttpServletResponse response) {
        User u = users.findByEmail(req.email().trim().toLowerCase(Locale.ROOT)).orElse(null);
        if (u == null) {
            encoder.matches(req.password(), dummyHash); // same timing as a real check
            throw badCredentials();
        }
        Instant now = Instant.now();
        if (u.getLockedUntil() != null && u.getLockedUntil().isAfter(now)) {
            throw new ApiException(HttpStatus.LOCKED, "ACCOUNT_LOCKED",
                    "Too many failed attempts. Try again in 15 minutes.");
        }
        if (!encoder.matches(req.password(), u.getPasswordHash())) {
            int failures = u.getFailedLoginAttempts() + 1;
            u.setFailedLoginAttempts(failures);
            if (failures >= MAX_FAILURES) {
                u.setLockedUntil(now.plus(LOCK_TIME));
                u.setFailedLoginAttempts(0);
            }
            throw badCredentials();
        }
        if (!u.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been deactivated. Please contact the shop.");
        }
        if (adminOnly && !u.getRoleCode().isAdmin()) throw badCredentials();

        u.setFailedLoginAttempts(0);
        u.setLockedUntil(null);
        u.setLastLoginAt(now);
        establishSession(u, request, response);
        return DtoMapper.user(u);
    }

    @Transactional
    public UserDto register(RegisterRequest req, HttpServletRequest request, HttpServletResponse response) {
        if (!req.password().equals(req.confirmPassword())) throw ApiException.badRequest("Passwords do not match.");
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) throw ApiException.duplicate("An account with this email already exists. Try logging in.");
        User u = new User();
        u.setRole(roles.findByCode(RoleCode.CUSTOMER).orElseThrow());
        u.setFullName(req.fullName().trim());
        u.setEmail(email);
        u.setPhone(PhoneUtils.normalize(req.phone()));
        u.setPasswordHash(encoder.encode(req.password()));
        u.setLastLoginAt(Instant.now());
        users.save(u);
        establishSession(u, request, response);
        return DtoMapper.user(u);
    }

    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
    }

    /** The signed-in user, or empty when the account no longer exists. */
    @Transactional(propagation = Propagation.SUPPORTS, readOnly = true)
    public Optional<UserDto> findMe(Long userId) {
        return users.findById(userId).map(DtoMapper::user);
    }

    @Transactional(propagation = Propagation.SUPPORTS, readOnly = true)
    public UserDto me(Long userId) {
        return users.findById(userId).map(DtoMapper::user)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Please log in to continue."));
    }

    private void establishSession(User u, HttpServletRequest request, HttpServletResponse response) {
        HttpSession existing = request.getSession(false);
        if (existing != null) request.changeSessionId();
        else request.getSession(true);
        AppUserPrincipal principal = AppUserPrincipal.of(u);
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()));
        SecurityContextHolder.setContext(ctx);
        contextRepository.saveContext(ctx, request, response);
    }

    private static ApiException badCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Incorrect email or password.");
    }
}
