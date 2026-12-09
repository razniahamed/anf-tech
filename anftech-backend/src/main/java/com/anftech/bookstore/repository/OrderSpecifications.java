package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.CustomerOrder;
import com.anftech.bookstore.entity.enums.OrderStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

public final class OrderSpecifications {

    private OrderSpecifications() {}

    /** q matches order number, customer name or phone; from/to are UTC instants (inclusive/exclusive). */
    public static Specification<CustomerOrder> of(String q, Collection<OrderStatus> statuses, Instant from, Instant to) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase() + "%";
                String digits = q.replaceAll("\\D", "");
                List<Predicate> or = new ArrayList<>();
                or.add(cb.like(cb.lower(root.get("orderNumber")), like));
                or.add(cb.like(cb.lower(root.get("customerName")), like));
                if (digits.length() >= 3) {
                    // match on the last digits so 0771234567 finds +94771234567
                    String tail = digits.length() > 9 ? digits.substring(digits.length() - 9) : digits;
                    or.add(cb.like(root.get("customerPhone"), "%" + tail + "%"));
                }
                p.add(cb.or(or.toArray(Predicate[]::new)));
            }
            if (statuses != null && !statuses.isEmpty()) p.add(root.get("status").in(statuses));
            if (from != null) p.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from));
            if (to != null) p.add(cb.lessThan(root.get("createdAt"), to));
            return cb.and(p.toArray(Predicate[]::new));
        };
    }
}
