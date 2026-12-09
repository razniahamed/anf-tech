package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.Grade;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface GradeRepository extends TaxonomyRepository<Grade> {

    /** Active grades that have at least one live subject offering in the given medium. */
    @Query("""
            select distinct g from SubjectOffering o join o.grade g join o.language l join o.subject s
            where l.slug = :languageSlug and l.active = true and g.active = true and s.active = true and o.active = true
            order by g.displayOrder, g.name""")
    List<Grade> findOfferedInLanguage(String languageSlug);
}