package com.anftech.bookstore.security;

import com.anftech.bookstore.config.AppProperties;
import com.anftech.bookstore.repository.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * HttpSession authentication + cookie CSRF token (XSRF-TOKEN cookie → X-XSRF-TOKEN header).
 * Deny by default; every URL rule mirrors the access matrix in 06 §7.
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private static final String SA = "SUPER_ADMIN";
    private static final String STAFF = "STAFF";
    private static final String CUSTOMER = "CUSTOMER";

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, RestAuthHandlers handlers,
                                            SecurityContextRepository contextRepository,
                                            UserRepository users) throws Exception {
        CookieCsrfTokenRepository csrfRepo = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepo.setCookiePath("/");
        CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();
        // load the token on every request so the XSRF-TOKEN cookie is always present for the SPA
        csrfHandler.setCsrfRequestAttributeName(null);

        http
            .csrf(c -> c.csrfTokenRepository(csrfRepo).csrfTokenRequestHandler(csrfHandler))
            .cors(c -> {})
            .securityContext(c -> c.securityContextRepository(contextRepository))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .requestCache(AbstractHttpConfigurer::disable)
            .exceptionHandling(e -> e.authenticationEntryPoint(handlers).accessDeniedHandler(handlers))
            .addFilterAfter(new ActiveUserFilter(users), SecurityContextHolderFilter.class)
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/error").permitAll()
                .requestMatchers("/uploads/**", "/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()

                // admin
                .requestMatchers(HttpMethod.POST, "/api/admin/auth/login").permitAll()
                .requestMatchers("/api/admin/users/**", "/api/admin/settings/**").hasRole(SA)
                .requestMatchers(HttpMethod.PATCH, "/api/admin/customers/*/status").hasRole(SA)
                .requestMatchers(HttpMethod.POST, "/api/admin/customers/*/reset-password").hasRole(SA)
                .requestMatchers(HttpMethod.POST, "/api/admin/product-types/**").hasRole(SA)
                .requestMatchers(HttpMethod.PUT, "/api/admin/product-types/**").hasRole(SA)
                .requestMatchers(HttpMethod.PATCH, "/api/admin/product-types/**").hasRole(SA)
                .requestMatchers("/api/admin/**").hasAnyRole(STAFF, SA)

                // registered customers
                .requestMatchers("/api/account/**").hasRole(CUSTOMER)
                .requestMatchers(HttpMethod.POST, "/api/cart/validate").permitAll()
                .requestMatchers("/api/cart/**").hasRole(CUSTOMER)

                // public
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/orders").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/student-enquiries").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/**").permitAll()
                .anyRequest().denyAll());
        return http.build();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** CORS is only a fallback: normally the SPA and API share one origin. */
    @Bean
    CorsConfigurationSource corsConfigurationSource(AppProperties props) {
        CorsConfiguration cfg = new CorsConfiguration();
        List<String> origins = props.corsAllowedOrigins() == null ? List.of() : props.corsAllowedOrigins();
        cfg.setAllowedOrigins(origins);
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN", "X-Requested-With", "X-Visitor-Token"));
        cfg.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cfg);
        return source;
    }
}
