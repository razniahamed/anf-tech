package com.anftech.bookstore.controller.pub;

import com.anftech.bookstore.dto.AuthDtos.LoginRequest;
import com.anftech.bookstore.dto.AuthDtos.RegisterRequest;
import com.anftech.bookstore.dto.AuthDtos.UserDto;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Session login/logout/registration (06 §2). */
@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService auth;
    private final CurrentUser currentUser;

    public AuthController(AuthService auth, CurrentUser currentUser) {
        this.auth = auth;
        this.currentUser = currentUser;
    }

    /** Reading the token makes Spring write the XSRF-TOKEN cookie. */
    @GetMapping("/auth/csrf")
    public ResponseEntity<Void> csrf(CsrfToken token) {
        token.getToken();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto register(@Valid @RequestBody RegisterRequest req, HttpServletRequest request, HttpServletResponse response) {
        return auth.register(req, request, response);
    }

    @PostMapping("/auth/login")
    public UserDto login(@Valid @RequestBody LoginRequest req, HttpServletRequest request, HttpServletResponse response) {
        return auth.login(req, false, request, response);
    }

    @PostMapping("/admin/auth/login")
    public UserDto adminLogin(@Valid @RequestBody LoginRequest req, HttpServletRequest request, HttpServletResponse response) {
        return auth.login(req, true, request, response);
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        auth.logout(request);
        return ResponseEntity.noContent().build();
    }

    /**
     * "Who am I?" probe called on every page load. Login is optional on the public site, so a guest
     * (or an expired session) gets 204 No Content rather than a 401 "Please log in" error.
     */
    @GetMapping("/auth/me")
    public ResponseEntity<UserDto> me() {
        return currentUser.id().flatMap(auth::findMe)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }
}
