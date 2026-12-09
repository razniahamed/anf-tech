package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.Subject;

import java.util.List;

public interface SubjectRepository extends TaxonomyRepository<Subject> {

    List<Subject> findByActiveTrueAndPopularTrueOrderByDisplayOrderAscNameAsc();

    List<Subject> findByNameContainingIgnoreCaseOrderByDisplayOrderAscNameAsc(String q);
}