package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.Unit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface UnitRepository extends JpaRepository<Unit, Long> {

    List<Unit> findByOffering_IdAndTerm_IdOrderByDisplayOrderAscUnitNumberAsc(Long offeringId, Long termId);

    List<Unit> findByOffering_IdAndTerm_IdAndActiveTrueOrderByDisplayOrderAscUnitNumberAsc(Long offeringId, Long termId);

    boolean existsByOffering_IdAndTerm_IdAndUnitNumber(Long offeringId, Long termId, Integer unitNumber);

    boolean existsByOffering_IdAndTerm_IdAndUnitNumberAndIdNot(Long offeringId, Long termId, Integer unitNumber, Long id);

    long countByOffering_Id(Long offeringId);

    long countByTerm_Id(Long termId);

    @Query("""
            select u from Unit u join fetch u.offering o join fetch o.language join fetch o.grade join fetch o.subject
            join fetch u.term t
            where (:languageId is null or o.language.id = :languageId)
              and (:gradeId is null or o.grade.id = :gradeId)
              and (:subjectId is null or o.subject.id = :subjectId)
              and (:termId is null or t.id = :termId)
            order by o.language.displayOrder, o.grade.displayOrder, o.subject.name, t.displayOrder, u.unitNumber""")
    List<Unit> search(Long languageId, Long gradeId, Long subjectId, Long termId);
}