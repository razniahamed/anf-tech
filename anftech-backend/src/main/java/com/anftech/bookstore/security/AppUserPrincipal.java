package com.anftech.bookstore.security;

import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.entity.enums.RoleCode;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.io.Serial;
import java.io.Serializable;
import java.util.Collection;
import java.util.List;

/** What we keep in the HttpSession: small, serialisable, no entity references. */
public record AppUserPrincipal(Long id, String email, String fullName, RoleCode role)
        implements UserDetails, Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    public static AppUserPrincipal of(User u) {
        return new AppUserPrincipal(u.getId(), u.getEmail(), u.getFullName(), u.getRoleCode());
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() { return null; }

    @Override
    public String getUsername() { return email; }
}
