package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.TaxonomyEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

import java.util.List;
import java.util.Optional;

/** Common finders for languages, grades, subjects, terms and product types. */
@NoRepositoryBean
public interface TaxonomyRepository<T extends TaxonomyEntity> extends JpaRepository<T, Long> {

    Optional<T> findBySlug(String slug);

    Optional<T> findBySlugAndActiveTrue(String slug);

    List<T> findAllByOrderByDisplayOrderAscNameAsc();

    List<T> findByActiveTrueOrderByDisplayOrderAscNameAsc();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);
}
