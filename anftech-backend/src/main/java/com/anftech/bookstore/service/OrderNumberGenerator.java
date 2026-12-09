package com.anftech.bookstore.service;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;
import java.time.ZoneId;

/**
 * ANF-&lt;year&gt;-&lt;6-digit sequence&gt; from the number_sequences table (MySQL has no sequences).
 * Runs inside the caller's order transaction, so a failed order rolls the counter back too.
 */
@Component
public class OrderNumberGenerator {

    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");

    private final EntityManager em;

    public OrderNumberGenerator(EntityManager em) {
        this.em = em;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public String next() {
        em.createNativeQuery("UPDATE number_sequences SET seq_value = LAST_INSERT_ID(seq_value + 1) WHERE name = 'ORDER_NUMBER'")
                .executeUpdate();
        Number n = (Number) em.createNativeQuery("SELECT LAST_INSERT_ID()").getSingleResult();
        return format(Year.now(COLOMBO).getValue(), n.longValue());
    }

    static String format(int year, long seq) {
        return "ANF-%d-%06d".formatted(year, seq);
    }
}
