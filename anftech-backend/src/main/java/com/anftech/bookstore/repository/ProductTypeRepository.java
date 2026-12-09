package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.ProductType;

public interface ProductTypeRepository extends TaxonomyRepository<ProductType> {

    boolean existsByCode(String code);
}