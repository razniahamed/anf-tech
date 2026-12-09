package com.anftech.bookstore.dto;

import com.anftech.bookstore.entity.enums.ProductCategory;
import com.anftech.bookstore.entity.enums.StockStatus;

import java.math.BigDecimal;
import java.util.List;

/** Public catalogue responses (06 §3). */
public final class CatalogDtos {

    private CatalogDtos() {}

    public record LanguageDto(Long id, String name, String nativeName, String slug, String description, String imageUrl) {}

    public record GradeDto(Long id, String name, String slug) {}

    public record SubjectOptionDto(Long offeringId, Long subjectId, String name, String localName, String slug,
                                   String imageUrl, long productCount) {}

    public record TermOptionDto(Long id, String name, String slug, long productCount) {}

    public record TermsResponse(List<TermOptionDto> terms, long generalCount) {}

    public record UnitDto(Long id, int unitNumber, String title, String description) {}

    public record ProductTypeDto(Long id, String name, String slug, ProductCategory category) {}

    public record Ref(String name, String slug) {}

    public record SubjectRef(String name, String localName, String slug) {}

    public record TypeRef(String name, String slug, ProductCategory category) {}

    public record UnitRef(int unitNumber, String title) {}

    public record ImageDto(Long id, String url, String altText, boolean isCover, int displayOrder) {}

    public record ProductCardDto(Long id, String slug, String name, String author, BigDecimal price,
                                 String shortDescription, String coverImageUrl, TypeRef type,
                                 StockStatus availability, Integer stockQuantity,
                                 String languageName, String gradeName, String subjectName) {}

    public record ProductDetailDto(Long id, String slug, String name, String author, String publisher,
                                   BigDecimal price, String shortDescription, String description,
                                   String coverImageUrl, List<ImageDto> images, TypeRef type,
                                   StockStatus availability, Integer stockQuantity,
                                   Ref language, Ref grade, SubjectRef subject, Ref term, UnitRef unit,
                                   int maxOrderQuantity) {}

    public record SuggestDto(String slug, String name, String coverImageUrl, BigDecimal price,
                             String languageName, String gradeName) {}

    public record Breadcrumb(Ref language, Ref grade, SubjectRef subject, Ref term) {}

    public record UnitGroup(Long id, int unitNumber, String title, String description, List<ProductCardDto> products) {}

    public record MaterialsResponse(Breadcrumb breadcrumb, List<UnitGroup> units,
                                    List<ProductCardDto> otherMaterials, long totalProducts) {}

    public record Hero(String title, String subtitle, String imageUrl, String buttonText) {}

    public record PopularSubject(Long id, String name, String slug, String imageUrl) {}

    public record HomeResponse(Hero hero, List<LanguageDto> languages, List<ProductCardDto> featured,
                               List<ProductCardDto> newArrivals, List<ProductCardDto> bestSellers,
                               List<PopularSubject> popularSubjects) {}
}
