package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.SubjectOffering;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SubjectOfferingRepository extends JpaRepository<SubjectOffering, Long> {

    Optional<SubjectOffering> findByLanguage_IdAndGrade_IdAndSubject_Id(Long languageId, Long gradeId, Long subjectId);

    boolean existsByLanguage_IdAndGrade_IdAndSubject_Id(Long languageId, Long gradeId, Long subjectId);

    long countByLanguage_Id(Long id);

    long countByGrade_Id(Long id);

    long countBySubject_Id(Long id);

    /** Live offering by slugs (public browse). */
    @Query("""
            select o from SubjectOffering o join fetch o.language l join fetch o.grade g join fetch o.subject s
            where l.slug = :language and g.slug = :grade and s.slug = :subject
              and o.active = true and l.active = true and g.active = true and s.active = true""")
    Optional<SubjectOffering> findLive(String language, String grade, String subject);

    @Query("""
            select o from SubjectOffering o join fetch o.language l join fetch o.grade g join fetch o.subject s
            where l.slug = :language and g.slug = :grade
              and o.active = true and l.active = true and g.active = true and s.active = true
            order by o.displayOrder, s.displayOrder, s.name""")
    List<SubjectOffering> findLiveForLanguageAndGrade(String language, String grade);

    @Query("""
            select o from SubjectOffering o join fetch o.language l join fetch o.grade g join fetch o.subject s
            where (:languageId is null or l.id = :languageId)
              and (:gradeId is null or g.id = :gradeId)
              and (:subjectId is null or s.id = :subjectId)
            order by l.displayOrder, g.displayOrder, o.displayOrder, s.name""")
    List<SubjectOffering> search(Long languageId, Long gradeId, Long subjectId);
}