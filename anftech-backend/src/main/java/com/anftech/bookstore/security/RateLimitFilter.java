package com.anftech.bookstore.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple in-memory per-IP sliding-window limits (NFR-05, FR-C-46):
 * login 10/min, register 5/hour, order creation and student enquiries 5 per 10 min.
 * Enough for one server; Nginx limit_req adds a second layer in production.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private record Rule(int max, Duration window) {}

    private static final Map<String, Rule> RULES = Map.of(
            "POST /api/auth/login", new Rule(10, Duration.ofMinutes(1)),
            "POST /api/admin/auth/login", new Rule(10, Duration.ofMinutes(1)),
            "POST /api/auth/register", new Rule(5, Duration.ofHours(1)),
            "POST /api/orders", new Rule(5, Duration.ofMinutes(10)),
            "POST /api/student-enquiries", new Rule(5, Duration.ofMinutes(10)));

    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String key = req.getMethod() + " " + req.getRequestURI();
        Rule rule = RULES.get(key);
        if (rule != null && !allow(key + "|" + req.getRemoteAddr(), rule)) {
            JsonErrorWriter.write(req, res, 429, "TOO_MANY_REQUESTS", "Too many attempts. Please wait a few minutes and try again.");
            return;
        }
        chain.doFilter(req, res);
    }

    private boolean allow(String key, Rule rule) {
        long now = System.currentTimeMillis();
        long cutoff = now - rule.window().toMillis();
        Deque<Long> q = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && q.peekFirst() < cutoff) q.pollFirst();
            if (q.size() >= rule.max()) return false;
            q.addLast(now);
        }
        if (hits.size() > 10_000) hits.entrySet().removeIf(e -> e.getValue().isEmpty());
        return true;
    }
}
