package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.Product;
import com.anftech.bookstore.entity.enums.ProductCategory;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Builds the product list/search query from optional filters (public and admin). */
public final class ProductSpecifications {

    private ProductSpecifications() {}

    /**
     * @param publicOnly   true for customer endpoints: active, not deleted, whole taxonomy path active
     * @param words        search words (null = no text filter), see {@link #words(String)}
     * @param termSlug     "general" means products without a term
     * @param stockStatus  IN | LOW | OUT (admin)
     */
    public record Filter(
            boolean publicOnly,
            List<String> words,
            String languageSlug, String gradeSlug, String subjectSlug, String termSlug, Long unitId,
            String typeSlug, ProductCategory category,
            Long languageId, Long gradeId, Long subjectId, Long termId, Long typeId, Long offeringId,
            Boolean inStock, BigDecimal minPrice, BigDecimal maxPrice,
            Boolean featured, Boolean active, String stockStatus) {
    }

    /** Splits a query into words; "grade 10" keeps working because grade names are "Grade 10". */
    public static List<String> words(String q) {
        if (q == null || q.isBlank()) return null;
        List<String> out = new ArrayList<>();
        for (String w : q.trim().toLowerCase().split("\\s+")) {
            if (w.isBlank()) continue;
            if (w.equals("maths")) w = "math";
            if (w.endsWith("s") && w.length() > 4 && w.matches("[a-z]+")) w = w.substring(0, w.length() - 1); // papers → paper
            out.add(w);
            if (out.size() == 8) break;
        }
        return out.isEmpty() ? null : out;
    }

    public static Specification<Product> of(Filter f) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            Join<Object, Object> offering = root.join("offering");
            Join<Object, Object> language = offering.join("language");
            Join<Object, Object> grade = offering.join("grade");
            Join<Object, Object> subject = offering.join("subject");
            Join<Object, Object> type = root.join("productType");
            Join<Object, Object> term = root.join("term", JoinType.LEFT);
            Join<Object, Object> unit = root.join("unit", JoinType.LEFT);

            p.add(cb.isNull(root.get("deletedAt")));
            if (f.publicOnly()) {
                p.add(cb.isTrue(root.get("active")));
                p.add(cb.isTrue(offering.get("active")));
                p.add(cb.isTrue(language.get("active")));
                p.add(cb.isTrue(grade.get("active")));
                p.add(cb.isTrue(subject.get("active")));
                p.add(cb.isTrue(type.get("active")));
                p.add(cb.or(cb.isNull(term.get("id")), cb.isTrue(term.get("active"))));
                p.add(cb.or(cb.isNull(unit.get("id")), cb.isTrue(unit.get("active"))));
            }
            if (f.words() != null) {
                // every word must appear in at least one descriptive field (works for Tamil/Sinhala too)
                for (String w : f.words()) {
                    String like = "%" + w.toLowerCase().replace("%", "\\%").replace("_", "\\_") + "%";
                    p.add(cb.or(
                            cb.like(cb.lower(root.get("name")), like),
                            cb.like(cb.lower(cb.coalesce(root.get("author"), "")), like),
                            cb.like(cb.lower(cb.coalesce(root.get("publisher"), "")), like),
                            cb.like(cb.lower(subject.get("name")), like),
                            cb.like(cb.lower(cb.coalesce(offering.get("localName"), "")), like),
                            cb.like(cb.lower(type.get("name")), like),
                            cb.like(cb.lower(language.get("name")), like),
                            cb.like(cb.lower(grade.get("name")), like)));
                }
            }
            if (f.languageSlug() != null) p.add(cb.equal(language.get("slug"), f.languageSlug()));
            if (f.gradeSlug() != null) p.add(cb.equal(grade.get("slug"), f.gradeSlug()));
            if (f.subjectSlug() != null) p.add(cb.equal(subject.get("slug"), f.subjectSlug()));
            if (f.termSlug() != null) {
                if ("general".equals(f.termSlug())) p.add(cb.isNull(root.get("term")));
                else p.add(cb.equal(term.get("slug"), f.termSlug()));
            }
            if (f.unitId() != null) p.add(cb.equal(unit.get("id"), f.unitId()));
            if (f.typeSlug() != null) p.add(cb.equal(type.get("slug"), f.typeSlug()));
            if (f.category() != null) p.add(cb.equal(type.get("category"), f.category()));
            if (f.languageId() != null) p.add(cb.equal(language.get("id"), f.languageId()));
            if (f.gradeId() != null) p.add(cb.equal(grade.get("id"), f.gradeId()));
            if (f.subjectId() != null) p.add(cb.equal(subject.get("id"), f.subjectId()));
            if (f.termId() != null) p.add(cb.equal(term.get("id"), f.termId()));
            if (f.typeId() != null) p.add(cb.equal(type.get("id"), f.typeId()));
            if (f.offeringId() != null) p.add(cb.equal(offering.get("id"), f.offeringId()));
            if (Boolean.TRUE.equals(f.inStock())) p.add(cb.greaterThan(root.get("stockQuantity"), 0));
            if (f.minPrice() != null) p.add(cb.greaterThanOrEqualTo(root.get("price"), f.minPrice()));
            if (f.maxPrice() != null) p.add(cb.lessThanOrEqualTo(root.get("price"), f.maxPrice()));
            if (f.featured() != null) p.add(cb.equal(root.get("featured"), f.featured()));
            if (f.active() != null) p.add(cb.equal(root.get("active"), f.active()));
            if (f.stockStatus() != null) {
                switch (f.stockStatus()) {
                    case "OUT" -> p.add(cb.equal(root.get("stockQuantity"), 0));
                    case "LOW" -> {
                        p.add(cb.greaterThan(root.get("stockQuantity"), 0));
                        p.add(cb.lessThanOrEqualTo(root.get("stockQuantity"), root.get("lowStockThreshold")));
                    }
                    case "IN" -> p.add(cb.greaterThan(root.get("stockQuantity"), root.get("lowStockThreshold")));
                    default -> { }
                }
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
    }
}
