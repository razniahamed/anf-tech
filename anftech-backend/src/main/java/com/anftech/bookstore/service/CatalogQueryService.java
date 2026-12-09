package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.CatalogDtos.Breadcrumb;
import com.anftech.bookstore.dto.CatalogDtos.GradeDto;
import com.anftech.bookstore.dto.CatalogDtos.Hero;
import com.anftech.bookstore.dto.CatalogDtos.HomeResponse;
import com.anftech.bookstore.dto.CatalogDtos.LanguageDto;
import com.anftech.bookstore.dto.CatalogDtos.MaterialsResponse;
import com.anftech.bookstore.dto.CatalogDtos.PopularSubject;
import com.anftech.bookstore.dto.CatalogDtos.ProductCardDto;
import com.anftech.bookstore.dto.CatalogDtos.ProductDetailDto;
import com.anftech.bookstore.dto.CatalogDtos.ProductTypeDto;
import com.anftech.bookstore.dto.CatalogDtos.Ref;
import com.anftech.bookstore.dto.CatalogDtos.SubjectOptionDto;
import com.anftech.bookstore.dto.CatalogDtos.SubjectRef;
import com.anftech.bookstore.dto.CatalogDtos.SuggestDto;
import com.anftech.bookstore.dto.CatalogDtos.TermOptionDto;
import com.anftech.bookstore.dto.CatalogDtos.TermsResponse;
import com.anftech.bookstore.dto.CatalogDtos.UnitDto;
import com.anftech.bookstore.dto.CatalogDtos.UnitGroup;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.entity.Product;
import com.anftech.bookstore.entity.SubjectOffering;
import com.anftech.bookstore.entity.Term;
import com.anftech.bookstore.entity.Unit;
import com.anftech.bookstore.entity.enums.ProductCategory;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.GradeRepository;
import com.anftech.bookstore.repository.LanguageRepository;
import com.anftech.bookstore.repository.ProductRepository;
import com.anftech.bookstore.repository.ProductSpecifications;
import com.anftech.bookstore.repository.ProductSpecifications.Filter;
import com.anftech.bookstore.repository.ProductTypeRepository;
import com.anftech.bookstore.repository.SubjectOfferingRepository;
import com.anftech.bookstore.repository.SubjectRepository;
import com.anftech.bookstore.repository.TermRepository;
import com.anftech.bookstore.repository.UnitRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** Read-only queries behind the customer website (06 §3). Inactive or deleted items never appear (FR-C-19). */
@Service
@Transactional(readOnly = true)
public class CatalogQueryService {

    public static final String GENERAL = "general";

    private final LanguageRepository languages;
    private final GradeRepository grades;
    private final SubjectRepository subjects;
    private final SubjectOfferingRepository offerings;
    private final TermRepository terms;
    private final UnitRepository units;
    private final ProductTypeRepository types;
    private final ProductRepository products;
    private final SettingsService settings;

    public CatalogQueryService(LanguageRepository languages, GradeRepository grades, SubjectRepository subjects,
                               SubjectOfferingRepository offerings, TermRepository terms, UnitRepository units,
                               ProductTypeRepository types, ProductRepository products, SettingsService settings) {
        this.languages = languages;
        this.grades = grades;
        this.subjects = subjects;
        this.offerings = offerings;
        this.terms = terms;
        this.units = units;
        this.types = types;
        this.products = products;
        this.settings = settings;
    }

    /** Public search/browse filter; every other field is optional. */
    public record Query(String q, String language, String grade, String subject, String term, Long unit,
                        String type, ProductCategory category, Boolean inStock, BigDecimal minPrice,
                        BigDecimal maxPrice, Boolean featured, String sort) {}

    public List<LanguageDto> languages() {
        return languages.findByActiveTrueOrderByDisplayOrderAscNameAsc().stream().map(DtoMapper::language).toList();
    }

    public List<GradeDto> grades(String languageSlug) {
        var list = languageSlug == null
                ? grades.findByActiveTrueOrderByDisplayOrderAscNameAsc()
                : grades.findOfferedInLanguage(languageSlug);
        return list.stream().map(g -> new GradeDto(g.getId(), g.getName(), g.getSlug())).toList();
    }

    public List<SubjectOptionDto> subjects(String language, String grade) {
        if (language == null || grade == null) throw ApiException.badRequest("language and grade are required.");
        return offerings.findLiveForLanguageAndGrade(language, grade).stream()
                .map(o -> new SubjectOptionDto(o.getId(), o.getSubject().getId(), o.getSubject().getName(),
                        o.getLocalName(), o.getSubject().getSlug(), DtoMapper.fileUrl(o.getSubject().getImagePath()),
                        count(publicFilter().offering(o.getId()))))
                .toList();
    }

    public TermsResponse terms(String language, String grade, String subject) {
        List<Term> active = terms.findByActiveTrueOrderByDisplayOrderAscNameAsc();
        if (language == null || grade == null || subject == null) {
            return new TermsResponse(active.stream().map(t -> new TermOptionDto(t.getId(), t.getName(), t.getSlug(), 0)).toList(), 0);
        }
        SubjectOffering o = liveOffering(language, grade, subject);
        List<TermOptionDto> list = active.stream()
                .map(t -> new TermOptionDto(t.getId(), t.getName(), t.getSlug(), count(publicFilter().offering(o.getId()).term(t.getSlug()))))
                .toList();
        long general = count(publicFilter().offering(o.getId()).term(GENERAL));
        return new TermsResponse(list, general);
    }

    public List<UnitDto> units(String language, String grade, String subject, String term) {
        SubjectOffering o = liveOffering(language, grade, subject);
        Term t = terms.findBySlugAndActiveTrue(term).orElseThrow(() -> ApiException.notFound("Term"));
        return units.findByOffering_IdAndTerm_IdAndActiveTrueOrderByDisplayOrderAscUnitNumberAsc(o.getId(), t.getId())
                .stream().map(u -> new UnitDto(u.getId(), u.getUnitNumber(), u.getTitle(), u.getDescription())).toList();
    }

    public List<ProductTypeDto> productTypes() {
        return types.findByActiveTrueOrderByDisplayOrderAscNameAsc().stream()
                .map(t -> new ProductTypeDto(t.getId(), t.getName(), t.getSlug(), t.getCategory())).toList();
    }

    public MaterialsResponse materials(Query q) {
        SubjectOffering o = liveOffering(q.language(), q.grade(), q.subject());
        boolean general = GENERAL.equals(q.term());
        Term term = general ? null : terms.findBySlugAndActiveTrue(q.term()).orElseThrow(() -> ApiException.notFound("Term"));

        FilterBuilder fb = publicFilter().offering(o.getId()).term(general ? GENERAL : term.getSlug())
                .type(q.type()).inStock(q.inStock()).price(q.minPrice(), q.maxPrice());
        List<Product> list = products.findAll(ProductSpecifications.of(fb.build()), sort(q.sort()));

        List<UnitGroup> groups = new ArrayList<>();
        List<ProductCardDto> other = new ArrayList<>();
        if (!general) {
            Map<Long, List<ProductCardDto>> byUnit = new LinkedHashMap<>();
            List<Unit> unitList = units.findByOffering_IdAndTerm_IdAndActiveTrueOrderByDisplayOrderAscUnitNumberAsc(o.getId(), term.getId());
            unitList.forEach(u -> byUnit.put(u.getId(), new ArrayList<>()));
            for (Product p : list) {
                if (p.getUnit() != null && byUnit.containsKey(p.getUnit().getId())) byUnit.get(p.getUnit().getId()).add(DtoMapper.card(p));
                else other.add(DtoMapper.card(p));
            }
            for (Unit u : unitList) {
                groups.add(new UnitGroup(u.getId(), u.getUnitNumber(), u.getTitle(), u.getDescription(), byUnit.get(u.getId())));
            }
        } else {
            list.forEach(p -> other.add(DtoMapper.card(p)));
        }
        Breadcrumb bc = new Breadcrumb(
                new Ref(o.getLanguage().getName(), o.getLanguage().getSlug()),
                new Ref(o.getGrade().getName(), o.getGrade().getSlug()),
                new SubjectRef(o.getSubject().getName(), o.getLocalName(), o.getSubject().getSlug()),
                general ? new Ref("All Terms / General", GENERAL) : new Ref(term.getName(), term.getSlug()));
        return new MaterialsResponse(bc, groups, other, list.size());
    }

    public PageResponse<ProductCardDto> search(Query q, int page, int size) {
        FilterBuilder fb = publicFilter().words(ProductSpecifications.words(q.q()))
                .language(q.language()).grade(q.grade()).subject(q.subject()).term(q.term()).unit(q.unit())
                .type(q.type()).category(q.category()).inStock(q.inStock()).price(q.minPrice(), q.maxPrice())
                .featured(q.featured());
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), sort(q.sort()));
        Page<Product> result = products.findAll(ProductSpecifications.of(fb.build()), pageable);
        return PageResponse.of(result, DtoMapper::card);
    }

    public ProductDetailDto product(String slug) {
        Product p = products.findBySlugAndDeletedAtIsNull(slug).filter(Product::isPublic)
                .orElseThrow(() -> ApiException.notFound("Product"));
        return DtoMapper.detail(p);
    }

    public List<ProductCardDto> related(String slug) {
        Product p = products.findBySlugAndDeletedAtIsNull(slug).filter(Product::isPublic)
                .orElseThrow(() -> ApiException.notFound("Product"));
        FilterBuilder fb = publicFilter().offering(p.getOffering().getId())
                .term(p.getTerm() == null ? GENERAL : p.getTerm().getSlug());
        return products.findAll(ProductSpecifications.of(fb.build()), PageRequest.of(0, 9, sort("newest")))
                .stream().filter(x -> !x.getId().equals(p.getId())).limit(8).map(DtoMapper::card).toList();
    }

    public List<SuggestDto> suggest(String q) {
        if (q == null || q.trim().length() < 2) return List.of();
        FilterBuilder fb = publicFilter().words(ProductSpecifications.words(q));
        return products.findAll(ProductSpecifications.of(fb.build()), PageRequest.of(0, 6, sort("name"))).stream()
                .map(p -> new SuggestDto(p.getSlug(), p.getName(), DtoMapper.coverUrl(p), p.getPrice(),
                        p.getOffering().getLanguage().getName(), p.getOffering().getGrade().getName()))
                .toList();
    }

    public HomeResponse home() {
        Map<String, String> s = settings.publicSettings();
        Hero hero = new Hero(s.get("home.hero_title"), s.get("home.hero_subtitle"), s.get("home.hero_image"),
                Objects.requireNonNullElse(s.get("home.hero_button_text"), "Browse Books"));
        PageRequest eight = PageRequest.of(0, 8, sort("newest"));
        List<ProductCardDto> featured = products.findAll(ProductSpecifications.of(publicFilter().featured(true).build()), eight)
                .stream().map(DtoMapper::card).toList();
        List<ProductCardDto> newest = products.findAll(ProductSpecifications.of(publicFilter().build()), eight)
                .stream().map(DtoMapper::card).toList();

        List<Long> bestIds = products.bestSellerIds(Instant.now().minus(Duration.ofDays(90)), PageRequest.of(0, 20));
        List<ProductCardDto> best = products.findAllById(bestIds).stream()
                .filter(Product::isPublic)
                .sorted((a, b) -> Integer.compare(bestIds.indexOf(a.getId()), bestIds.indexOf(b.getId())))
                .limit(8).map(DtoMapper::card).toList();
        if (best.isEmpty()) best = featured; // fallback until there are sales (Q8)

        List<PopularSubject> popular = subjects.findByActiveTrueAndPopularTrueOrderByDisplayOrderAscNameAsc().stream()
                .map(x -> new PopularSubject(x.getId(), x.getName(), x.getSlug(), DtoMapper.fileUrl(x.getImagePath())))
                .toList();
        return new HomeResponse(hero, languages(), featured, newest, best, popular);
    }

    // ------------------------------------------------------------------ helpers

    private SubjectOffering liveOffering(String language, String grade, String subject) {
        if (language == null || grade == null || subject == null) throw ApiException.badRequest("language, grade and subject are required.");
        return offerings.findLive(language, grade, subject).orElseThrow(() -> ApiException.notFound("Subject"));
    }

    private long count(FilterBuilder fb) {
        return products.count(ProductSpecifications.of(fb.build()));
    }

    static Sort sort(String sort) {
        if (sort == null) sort = "newest";
        return switch (sort) {
            case "price_asc", "price-asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.asc("name"));
            case "price_desc", "price-desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.asc("name"));
            case "name" -> Sort.by(Sort.Order.asc("name"));
            default -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        };
    }

    private static FilterBuilder publicFilter() {
        return new FilterBuilder(true);
    }

    /** Small fluent helper so call sites stay readable. */
    static final class FilterBuilder {
        private final boolean publicOnly;
        private List<String> words;
        private String language, grade, subject, term, type;
        private Long unit, offeringId;
        private ProductCategory category;
        private Boolean inStock, featured;
        private BigDecimal minPrice, maxPrice;

        FilterBuilder(boolean publicOnly) { this.publicOnly = publicOnly; }

        FilterBuilder words(List<String> v) { words = v; return this; }
        FilterBuilder language(String v) { language = v; return this; }
        FilterBuilder grade(String v) { grade = v; return this; }
        FilterBuilder subject(String v) { subject = v; return this; }
        FilterBuilder term(String v) { term = v; return this; }
        FilterBuilder unit(Long v) { unit = v; return this; }
        FilterBuilder type(String v) { type = v; return this; }
        FilterBuilder category(ProductCategory v) { category = v; return this; }
        FilterBuilder offering(Long v) { offeringId = v; return this; }
        FilterBuilder inStock(Boolean v) { inStock = v; return this; }
        FilterBuilder featured(Boolean v) { featured = v; return this; }
        FilterBuilder price(BigDecimal min, BigDecimal max) { minPrice = min; maxPrice = max; return this; }

        Filter build() {
            return new Filter(publicOnly, words, language, grade, subject, term, unit, type, category,
                    null, null, null, null, null, offeringId, inStock, minPrice, maxPrice, featured, null, null);
        }
    }
}
