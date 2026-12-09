package com.anftech.bookstore.controller.pub;

import com.anftech.bookstore.dto.CatalogDtos.GradeDto;
import com.anftech.bookstore.dto.CatalogDtos.HomeResponse;
import com.anftech.bookstore.dto.CatalogDtos.LanguageDto;
import com.anftech.bookstore.dto.CatalogDtos.MaterialsResponse;
import com.anftech.bookstore.dto.CatalogDtos.ProductCardDto;
import com.anftech.bookstore.dto.CatalogDtos.ProductDetailDto;
import com.anftech.bookstore.dto.CatalogDtos.ProductTypeDto;
import com.anftech.bookstore.dto.CatalogDtos.SubjectOptionDto;
import com.anftech.bookstore.dto.CatalogDtos.SuggestDto;
import com.anftech.bookstore.dto.CatalogDtos.TermsResponse;
import com.anftech.bookstore.dto.CatalogDtos.UnitDto;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.entity.enums.ProductCategory;
import com.anftech.bookstore.service.CatalogQueryService;
import com.anftech.bookstore.service.CatalogQueryService.Query;
import com.anftech.bookstore.service.SettingsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Public catalogue, search, home and public settings (06 §3). */
@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogQueryService catalog;
    private final SettingsService settings;

    public CatalogController(CatalogQueryService catalog, SettingsService settings) {
        this.catalog = catalog;
        this.settings = settings;
    }

    @GetMapping("/languages")
    public List<LanguageDto> languages() { return catalog.languages(); }

    @GetMapping("/grades")
    public List<GradeDto> grades(@RequestParam(required = false) String language) { return catalog.grades(language); }

    @GetMapping("/subjects")
    public List<SubjectOptionDto> subjects(@RequestParam String language, @RequestParam String grade) {
        return catalog.subjects(language, grade);
    }

    @GetMapping("/terms")
    public TermsResponse terms(@RequestParam(required = false) String language, @RequestParam(required = false) String grade,
                               @RequestParam(required = false) String subject) {
        return catalog.terms(language, grade, subject);
    }

    @GetMapping("/units")
    public List<UnitDto> units(@RequestParam String language, @RequestParam String grade,
                               @RequestParam String subject, @RequestParam String term) {
        return catalog.units(language, grade, subject, term);
    }

    @GetMapping("/product-types")
    public List<ProductTypeDto> productTypes() { return catalog.productTypes(); }

    @GetMapping("/browse/materials")
    public MaterialsResponse materials(@RequestParam String language, @RequestParam String grade,
                                       @RequestParam String subject, @RequestParam String term,
                                       @RequestParam(required = false) String type,
                                       @RequestParam(required = false) Boolean inStock,
                                       @RequestParam(required = false) BigDecimal minPrice,
                                       @RequestParam(required = false) BigDecimal maxPrice,
                                       @RequestParam(required = false) String sort) {
        return catalog.materials(new Query(null, language, grade, subject, term, null, type, null, inStock,
                minPrice, maxPrice, null, sort));
    }

    @GetMapping("/products")
    public PageResponse<ProductCardDto> products(@RequestParam(required = false) String q,
                                                 @RequestParam(required = false) String language,
                                                 @RequestParam(required = false) String grade,
                                                 @RequestParam(required = false) String subject,
                                                 @RequestParam(required = false) String term,
                                                 @RequestParam(required = false) Long unit,
                                                 @RequestParam(required = false) String type,
                                                 @RequestParam(required = false) ProductCategory category,
                                                 @RequestParam(required = false) Boolean inStock,
                                                 @RequestParam(required = false) BigDecimal minPrice,
                                                 @RequestParam(required = false) BigDecimal maxPrice,
                                                 @RequestParam(required = false) Boolean featured,
                                                 @RequestParam(required = false) String sort,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "20") int size) {
        return catalog.search(new Query(q, language, grade, subject, term, unit, type, category, inStock,
                minPrice, maxPrice, featured, sort), page, size);
    }

    @GetMapping("/products/suggest")
    public List<SuggestDto> suggest(@RequestParam(required = false) String q) { return catalog.suggest(q); }

    @GetMapping("/products/{slug}")
    public ProductDetailDto product(@PathVariable String slug) { return catalog.product(slug); }

    @GetMapping("/products/{slug}/related")
    public List<ProductCardDto> related(@PathVariable String slug) { return catalog.related(slug); }

    @GetMapping("/home")
    public HomeResponse home() { return catalog.home(); }

    @GetMapping("/settings/public")
    public Map<String, String> publicSettings() { return settings.publicSettings(); }
}
