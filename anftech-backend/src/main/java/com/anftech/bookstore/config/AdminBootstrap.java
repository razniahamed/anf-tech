package com.anftech.bookstore.config;

import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.entity.enums.RoleCode;
import com.anftech.bookstore.repository.RoleRepository;
import com.anftech.bookstore.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

/**
 * Creates the first SUPER_ADMIN from ANF_ADMIN_EMAIL / ANF_ADMIN_PASSWORD when none exists,
 * so no password hash is ever committed to Git.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final AppProperties props;
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;

    public AdminBootstrap(AppProperties props, UserRepository users, RoleRepository roles, PasswordEncoder encoder) {
        this.props = props;
        this.users = users;
        this.roles = roles;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.countByRole_Code(RoleCode.SUPER_ADMIN) > 0) return;
        AppProperties.BootstrapAdmin cfg = props.bootstrapAdmin();
        if (cfg == null || cfg.email() == null || cfg.email().isBlank() || cfg.password() == null || cfg.password().isBlank()) {
            log.warn("No SUPER_ADMIN exists. Set ANF_ADMIN_EMAIL and ANF_ADMIN_PASSWORD and restart to create one.");
            return;
        }
        String email = cfg.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            log.warn("Bootstrap admin email {} already belongs to another account; skipping.", email);
            return;
        }
        User u = new User();
        u.setRole(roles.findByCode(RoleCode.SUPER_ADMIN).orElseThrow());
        u.setFullName(cfg.fullName() == null || cfg.fullName().isBlank() ? "Shop Owner" : cfg.fullName());
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(cfg.password()));
        users.save(u);
        log.info("Created first SUPER_ADMIN account {}", email);
    }
}
