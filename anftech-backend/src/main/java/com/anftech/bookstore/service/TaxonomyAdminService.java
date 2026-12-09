package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AdminDtos.ProductTypeAdminDto;
import com.anftech.bookstore.dto.AdminDtos.ProductTypeRequest;
import com.anftech.bookstore.dto.AdminDtos.ReorderItem;
import com.anftech.bookstore.dto.AdminDtos.TaxonomyItemDto;
import com.anftech.bookstore.dto.AdminDtos.TaxonomyRequest;
import com.anftech.bookstore.entity.Grade;
import com.anftech.bookstore.entity.Language;
import com.anftech.bookstore.entity.ProductType;
import com.anftech.bookstore.entity.Subject;
import com.anftech.bookstore.entity.TaxonomyEntity;
import com.anftech.bookstore.entity.Term;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.GradeRepository;
import com.anftech.bookstore.repository.LanguageRepository;
import com.anftech.bookstore.repository.ProductRepository;
import com.anftech.bookstore.repository.ProductTypeRepository;
import com.anftech.bookstore.repository.SubjectOfferingRepository;
import com.anftech.bookstore.repository.SubjectRepository;
import com.anftech.bookstore.repository.TaxonomyRepository;
import com.anftech.bookstore.repository.TermRepository;
import com.anftech.bookstore.repository.UnitRepository;
import com.anftech.bookstore.service.storage.FileStorageService;
import com.anftech.bookstore.util.TextUtils;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Locale;

/**
 * Admin CRUD for languages (media), grades, subjects, terms and product types (06 §6.2).
 * Delete is blocked when the item is in use; deactivating is always allowed (BR-02).
 */
@Service
@PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
public class TaxonomyAdminService {

    private final LanguageRepository languages;
    private final GradeRepository grades;
    private final SubjectRepository subjects;
    private final TermRepository terms;
    private final ProductTypeRepository types;
    private final SubjectOfferingRepository offerings;
    private final UnitRepository units;
    private final ProductRepository products;
    private final FileStorageService storage;

    public TaxonomyAdminService(LanguageRepository languages, GradeRepository grades, SubjectRepository subjects,
                                TermRepository terms, ProductTypeRepository types, SubjectOfferingRepository offerings,
                                UnitRepository units, ProductRepository products, FileStorageService storage) {
        this.languages = languages;
        this.grades = grades;
        this.subjects = subjects;
        this.terms = terms;
        this.types = types;
        this.offerings = offerings;
        this.units = units;
        this.products = products;
        this.storage = storage;
    }

    // ================================================================== languages

    @Transactional(readOnly = true)
    public List<TaxonomyItemDto> listLanguages() {
        return languages.findAllByOrderByDisplayOrderAscNameAsc().stream().map(this::dto).toList();
    }

    @Transactional
    public TaxonomyItemDto createLanguage(TaxonomyRequest req) {
        Language l = new Language();
        apply(l, req, languages, null);
        l.setNativeName(TextUtils.trimToNull(req.nativeName()));
        l.setDescription(TextUtils.plain(req.description()));
        return dto(languages.save(l));
    }

    @Transactional
    public TaxonomyItemDto updateLanguage(Long id, TaxonomyRequest req) {
        Language l = languages.findById(id).orElseThrow(() -> ApiException.notFound("Medium"));
        apply(l, req, languages, id);
        l.setNativeName(TextUtils.trimToNull(req.nativeName()));
        l.setDescription(TextUtils.plain(req.description()));
        return dto(l);
    }

    @Transactional
    public TaxonomyItemDto languageImage(Long id, MultipartFile file) {
        Language l = languages.findById(id).orElseThrow(() -> ApiException.notFound("Medium"));
        String old = l.getImagePath();
        l.setImagePath(storage.storeImage(file, "languages/" + id));
        storage.delete(old);
        return dto(l);
    }

    @Transactional
    public void deleteLanguage(Long id) {
        Language l = languages.findById(id).orElseThrow(() -> ApiException.notFound("Medium"));
        long used = offerings.countByLanguage_Id(id);
        if (used > 0) throw ApiException.inUse("This medium is used by " + used + " subject assignment(s). Deactivate it instead.");
        storage.delete(l.getImagePath());
        languages.delete(l);
    }

    // ================================================================== grades

    @Transactional(readOnly = true)
    public List<TaxonomyItemDto> listGrades() {
        return grades.findAllByOrderByDisplayOrderAscNameAsc().stream().map(this::dto).toList();
    }

    @Transactional
    public TaxonomyItemDto createGrade(TaxonomyRequest req) {
        Grade g = new Grade();
        apply(g, req, grades, null);
        g.setDescription(TextUtils.plain(req.description()));
        return dto(grades.save(g));
    }

    @Transactional
    public TaxonomyItemDto updateGrade(Long id, TaxonomyRequest req) {
        Grade g = grades.findById(id).orElseThrow(() -> ApiException.notFound("Grade"));
        apply(g, req, grades, id);
        g.setDescription(TextUtils.plain(req.description()));
        return dto(g);
    }

    @Transactional
    public void deleteGrade(Long id) {
        Grade g = grades.findById(id).orElseThrow(() -> ApiException.notFound("Grade"));
        long used = offerings.countByGrade_Id(id);
        if (used > 0) throw ApiException.inUse("This grade is used by " + used + " subject assignment(s). Deactivate it instead.");
        grades.delete(g);
    }

    // ================================================================== subjects

    @Transactional(readOnly = true)
    public List<TaxonomyItemDto> listSubjects(String q) {
        List<Subject> list = q == null || q.isBlank()
                ? subjects.findAllByOrderByDisplayOrderAscNameAsc()
                : subjects.findByNameContainingIgnoreCaseOrderByDisplayOrderAscNameAsc(q.trim());
        return list.stream().map(this::dto).toList();
    }

    @Transactional
    public TaxonomyItemDto createSubject(TaxonomyRequest req) {
        Subject s = new Subject();
        apply(s, req, subjects, null);
        s.setDescription(TextUtils.plain(req.description()));
        s.setPopular(Boolean.TRUE.equals(req.popular()));
        return dto(subjects.save(s));
    }

    @Transactional
    public TaxonomyItemDto updateSubject(Long id, TaxonomyRequest req) {
        Subject s = subjects.findById(id).orElseThrow(() -> ApiException.notFound("Subject"));
        apply(s, req, subjects, id);
        s.setDescription(TextUtils.plain(req.description()));
        if (req.popular() != null) s.setPopular(req.popular());
        return dto(s);
    }

    @Transactional
    public TaxonomyItemDto subjectImage(Long id, MultipartFile file) {
        Subject s = subjects.findById(id).orElseThrow(() -> ApiException.notFound("Subject"));
        String old = s.getImagePath();
        s.setImagePath(storage.storeImage(file, "subjects/" + id));
        storage.delete(old);
        return dto(s);
    }

    @Transactional
    public void deleteSubject(Long id) {
        Subject s = subjects.findById(id).orElseThrow(() -> ApiException.notFound("Subject"));
        long used = offerings.countBySubject_Id(id);
        if (used > 0) throw ApiException.inUse("This subject is assigned to " + used + " medium/grade combination(s). Deactivate it instead.");
        storage.delete(s.getImagePath());
        subjects.delete(s);
    }

    // ================================================================== terms (fixed set: edit only)

    @Transactional(readOnly = true)
    public List<TaxonomyItemDto> listTerms() {
        return terms.findAllByOrderByDisplayOrderAscNameAsc().stream().map(this::dto).toList();
    }

    @Transactional
    public TaxonomyItemDto updateTerm(Long id, TaxonomyRequest req) {
        Term t = terms.findById(id).orElseThrow(() -> ApiException.notFound("Term"));
        String name = req.name().trim();
        if (terms.existsByNameIgnoreCaseAndIdNot(name, id)) throw ApiException.duplicate("A term with this name already exists.");
        t.setName(name);
        if (req.displayOrder() != null) t.setDisplayOrder(req.displayOrder());
        if (req.active() != null) t.setActive(req.active());
        return dto(t);
    }

    // ================================================================== product types

    @Transactional(readOnly = true)
    public List<ProductTypeAdminDto> listTypes() {
        return types.findAllByOrderByDisplayOrderAscNameAsc().stream().map(this::typeDto).toList();
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ProductTypeAdminDto createType(ProductTypeRequest req) {
        ProductType t = new ProductType();
        applyType(t, req, null);
        String code = t.getSlug().toUpperCase(Locale.ROOT).replace('-', '_');
        if (code.length() > 40) code = code.substring(0, 40);
        String base = code;
        for (int i = 2; types.existsByCode(code); i++) code = base + "_" + i;
        t.setCode(code);
        return typeDto(types.save(t));
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ProductTypeAdminDto updateType(Long id, ProductTypeRequest req) {
        ProductType t = types.findById(id).orElseThrow(() -> ApiException.notFound("Product type"));
        applyType(t, req, id);
        return typeDto(t);
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ProductTypeAdminDto setTypeActive(Long id, boolean active) {
        ProductType t = types.findById(id).orElseThrow(() -> ApiException.notFound("Product type"));
        t.setActive(active);
        return typeDto(t);
    }

    // ================================================================== shared

    public enum Kind { LANGUAGE, GRADE, SUBJECT, TERM }

    @Transactional
    public TaxonomyItemDto setActive(Kind kind, Long id, boolean active) {
        TaxonomyEntity e = find(kind, id);
        e.setActive(active);
        return dto(e);
    }

    @Transactional
    public void reorder(Kind kind, List<ReorderItem> items) {
        for (ReorderItem it : items) find(kind, it.id()).setDisplayOrder(it.displayOrder());
    }

    private TaxonomyEntity find(Kind kind, Long id) {
        return switch (kind) {
            case LANGUAGE -> languages.findById(id).orElseThrow(() -> ApiException.notFound("Medium"));
            case GRADE -> grades.findById(id).orElseThrow(() -> ApiException.notFound("Grade"));
            case SUBJECT -> subjects.findById(id).orElseThrow(() -> ApiException.notFound("Subject"));
            case TERM -> terms.findById(id).orElseThrow(() -> ApiException.notFound("Term"));
        };
    }

    private <T extends TaxonomyEntity> void apply(T e, TaxonomyRequest req, TaxonomyRepository<T> repo, Long id) {
        String name = req.name().trim();
        boolean nameTaken = id == null ? repo.existsByNameIgnoreCase(name) : repo.existsByNameIgnoreCaseAndIdNot(name, id);
        if (nameTaken) throw ApiException.duplicate("\"" + name + "\" already exists.");
        String slug = TextUtils.trimToNull(req.slug());
        if (slug == null) slug = uniqueSlug(TextUtils.slugify(name), repo, id);
        else if (id == null ? repo.existsBySlug(slug) : repo.existsBySlugAndIdNot(slug, id)) {
            throw ApiException.duplicate("The URL name \"" + slug + "\" is already used.");
        }
        e.setName(name);
        e.setSlug(slug);
        if (req.displayOrder() != null) e.setDisplayOrder(req.displayOrder());
        if (req.active() != null) e.setActive(req.active());
    }

    private void applyType(ProductType t, ProductTypeRequest req, Long id) {
        String name = req.name().trim();
        boolean nameTaken = id == null ? types.existsByNameIgnoreCase(name) : types.existsByNameIgnoreCaseAndIdNot(name, id);
        if (nameTaken) throw ApiException.duplicate("\"" + name + "\" already exists.");
        String slug = TextUtils.trimToNull(req.slug());
        if (slug == null) slug = uniqueSlug(TextUtils.slugify(name), types, id);
        else if (id == null ? types.existsBySlug(slug) : types.existsBySlugAndIdNot(slug, id)) {
            throw ApiException.duplicate("The URL name \"" + slug + "\" is already used.");
        }
        t.setName(name);
        t.setSlug(slug);
        t.setCategory(req.category());
        if (req.displayOrder() != null) t.setDisplayOrder(req.displayOrder());
        if (req.active() != null) t.setActive(req.active());
    }

    static <T extends TaxonomyEntity> String uniqueSlug(String base, TaxonomyRepository<T> repo, Long id) {
        String slug = base;
        for (int i = 2; id == null ? repo.existsBySlug(slug) : repo.existsBySlugAndIdNot(slug, id); i++) slug = base + "-" + i;
        return slug;
    }

    private TaxonomyItemDto dto(TaxonomyEntity e) {
        String nativeName = null, description = null, image = null;
        Boolean popular = null;
        long usage;
        switch (e) {
            case Language l -> {
                nativeName = l.getNativeName();
                description = l.getDescription();
                image = DtoMapper.fileUrl(l.getImagePath());
                usage = offerings.countByLanguage_Id(l.getId());
            }
            case Grade g -> {
                description = g.getDescription();
                usage = offerings.countByGrade_Id(g.getId());
            }
            case Subject s -> {
                description = s.getDescription();
                image = DtoMapper.fileUrl(s.getImagePath());
                popular = s.isPopular();
                usage = offerings.countBySubject_Id(s.getId());
            }
            case Term t -> usage = units.countByTerm_Id(t.getId()) + products.countByTerm_Id(t.getId());
            default -> usage = 0;
        }
        return new TaxonomyItemDto(e.getId(), e.getName(), nativeName, e.getSlug(), description, image, popular,
                e.getDisplayOrder(), e.isActive(), usage);
    }

    private ProductTypeAdminDto typeDto(ProductType t) {
        return new ProductTypeAdminDto(t.getId(), t.getCode(), t.getName(), t.getSlug(), t.getCategory(),
                t.getDisplayOrder(), t.isActive(), products.countByProductType_Id(t.getId()));
    }
}
