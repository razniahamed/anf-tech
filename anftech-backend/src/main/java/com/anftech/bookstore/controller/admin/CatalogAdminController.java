package com.anftech.bookstore.controller.admin;

import com.anftech.bookstore.dto.AdminDtos.BulkOfferingRequest;
import com.anftech.bookstore.dto.AdminDtos.BulkOfferingResult;
import com.anftech.bookstore.dto.AdminDtos.OfferingDto;
import com.anftech.bookstore.dto.AdminDtos.OfferingRequest;
import com.anftech.bookstore.dto.AdminDtos.OfferingUpdateRequest;
import com.anftech.bookstore.dto.AdminDtos.ProductTypeAdminDto;
import com.anftech.bookstore.dto.AdminDtos.ProductTypeRequest;
import com.anftech.bookstore.dto.AdminDtos.ReorderItem;
import com.anftech.bookstore.dto.AdminDtos.StatusRequest;
import com.anftech.bookstore.dto.AdminDtos.TaxonomyItemDto;
import com.anftech.bookstore.dto.AdminDtos.TaxonomyRequest;
import com.anftech.bookstore.dto.AdminDtos.UnitAdminDto;
import com.anftech.bookstore.dto.AdminDtos.UnitRequest;
import com.anftech.bookstore.service.OfferingAdminService;
import com.anftech.bookstore.service.TaxonomyAdminService;
import com.anftech.bookstore.service.TaxonomyAdminService.Kind;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** Catalogue structure: media, grades, subjects, terms, product types, subject assignments, units (06 §6.2–6.3). */
@RestController
@RequestMapping("/api/admin")
public class CatalogAdminController {

    private final TaxonomyAdminService taxonomy;
    private final OfferingAdminService offerings;

    public CatalogAdminController(TaxonomyAdminService taxonomy, OfferingAdminService offerings) {
        this.taxonomy = taxonomy;
        this.offerings = offerings;
    }

    // ---------------------------------------------------------------- languages
    @GetMapping("/languages")
    public List<TaxonomyItemDto> languages() { return taxonomy.listLanguages(); }

    @PostMapping("/languages")
    @ResponseStatus(HttpStatus.CREATED)
    public TaxonomyItemDto createLanguage(@Valid @RequestBody TaxonomyRequest r) { return taxonomy.createLanguage(r); }

    @PutMapping("/languages/{id}")
    public TaxonomyItemDto updateLanguage(@PathVariable Long id, @Valid @RequestBody TaxonomyRequest r) { return taxonomy.updateLanguage(id, r); }

    @PatchMapping("/languages/{id}/status")
    public TaxonomyItemDto languageStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return taxonomy.setActive(Kind.LANGUAGE, id, r.active()); }

    @PostMapping("/languages/{id}/image")
    public TaxonomyItemDto languageImage(@PathVariable Long id, @RequestPart("file") MultipartFile file) { return taxonomy.languageImage(id, file); }

    @PutMapping("/languages/order")
    public ResponseEntity<Void> reorderLanguages(@Valid @RequestBody List<ReorderItem> items) { taxonomy.reorder(Kind.LANGUAGE, items); return noContent(); }

    @DeleteMapping("/languages/{id}")
    public ResponseEntity<Void> deleteLanguage(@PathVariable Long id) { taxonomy.deleteLanguage(id); return noContent(); }

    // ---------------------------------------------------------------- grades
    @GetMapping("/grades")
    public List<TaxonomyItemDto> grades() { return taxonomy.listGrades(); }

    @PostMapping("/grades")
    @ResponseStatus(HttpStatus.CREATED)
    public TaxonomyItemDto createGrade(@Valid @RequestBody TaxonomyRequest r) { return taxonomy.createGrade(r); }

    @PutMapping("/grades/{id}")
    public TaxonomyItemDto updateGrade(@PathVariable Long id, @Valid @RequestBody TaxonomyRequest r) { return taxonomy.updateGrade(id, r); }

    @PatchMapping("/grades/{id}/status")
    public TaxonomyItemDto gradeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return taxonomy.setActive(Kind.GRADE, id, r.active()); }

    @PutMapping("/grades/order")
    public ResponseEntity<Void> reorderGrades(@Valid @RequestBody List<ReorderItem> items) { taxonomy.reorder(Kind.GRADE, items); return noContent(); }

    @DeleteMapping("/grades/{id}")
    public ResponseEntity<Void> deleteGrade(@PathVariable Long id) { taxonomy.deleteGrade(id); return noContent(); }

    // ---------------------------------------------------------------- subjects
    @GetMapping("/subjects")
    public List<TaxonomyItemDto> subjects(@RequestParam(required = false) String q) { return taxonomy.listSubjects(q); }

    @PostMapping("/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    public TaxonomyItemDto createSubject(@Valid @RequestBody TaxonomyRequest r) { return taxonomy.createSubject(r); }

    @PutMapping("/subjects/{id}")
    public TaxonomyItemDto updateSubject(@PathVariable Long id, @Valid @RequestBody TaxonomyRequest r) { return taxonomy.updateSubject(id, r); }

    @PatchMapping("/subjects/{id}/status")
    public TaxonomyItemDto subjectStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return taxonomy.setActive(Kind.SUBJECT, id, r.active()); }

    @PostMapping("/subjects/{id}/image")
    public TaxonomyItemDto subjectImage(@PathVariable Long id, @RequestPart("file") MultipartFile file) { return taxonomy.subjectImage(id, file); }

    @PutMapping("/subjects/order")
    public ResponseEntity<Void> reorderSubjects(@Valid @RequestBody List<ReorderItem> items) { taxonomy.reorder(Kind.SUBJECT, items); return noContent(); }

    @DeleteMapping("/subjects/{id}")
    public ResponseEntity<Void> deleteSubject(@PathVariable Long id) { taxonomy.deleteSubject(id); return noContent(); }

    // ---------------------------------------------------------------- terms
    @GetMapping("/terms")
    public List<TaxonomyItemDto> terms() { return taxonomy.listTerms(); }

    @PutMapping("/terms/{id}")
    public TaxonomyItemDto updateTerm(@PathVariable Long id, @Valid @RequestBody TaxonomyRequest r) { return taxonomy.updateTerm(id, r); }

    @PatchMapping("/terms/{id}/status")
    public TaxonomyItemDto termStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return taxonomy.setActive(Kind.TERM, id, r.active()); }

    // ---------------------------------------------------------------- product types
    @GetMapping("/product-types")
    public List<ProductTypeAdminDto> types() { return taxonomy.listTypes(); }

    @PostMapping("/product-types")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductTypeAdminDto createType(@Valid @RequestBody ProductTypeRequest r) { return taxonomy.createType(r); }

    @PutMapping("/product-types/{id}")
    public ProductTypeAdminDto updateType(@PathVariable Long id, @Valid @RequestBody ProductTypeRequest r) { return taxonomy.updateType(id, r); }

    @PatchMapping("/product-types/{id}/status")
    public ProductTypeAdminDto typeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return taxonomy.setTypeActive(id, r.active()); }

    // ---------------------------------------------------------------- subject assignments
    @GetMapping("/subject-offerings")
    public List<OfferingDto> offerings(@RequestParam(required = false) Long languageId, @RequestParam(required = false) Long gradeId,
                                       @RequestParam(required = false) Long subjectId) {
        return offerings.list(languageId, gradeId, subjectId);
    }

    @PostMapping("/subject-offerings")
    @ResponseStatus(HttpStatus.CREATED)
    public OfferingDto createOffering(@Valid @RequestBody OfferingRequest r) { return offerings.create(r); }

    @PostMapping("/subject-offerings/bulk")
    public BulkOfferingResult bulk(@Valid @RequestBody BulkOfferingRequest r) { return offerings.bulk(r); }

    @PutMapping("/subject-offerings/{id}")
    public OfferingDto updateOffering(@PathVariable Long id, @Valid @RequestBody OfferingUpdateRequest r) { return offerings.update(id, r); }

    @PatchMapping("/subject-offerings/{id}/status")
    public OfferingDto offeringStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return offerings.setActive(id, r.active()); }

    @DeleteMapping("/subject-offerings/{id}")
    public ResponseEntity<Void> deleteOffering(@PathVariable Long id) { offerings.delete(id); return noContent(); }

    // ---------------------------------------------------------------- units
    @GetMapping("/units")
    public List<UnitAdminDto> units(@RequestParam(required = false) Long languageId, @RequestParam(required = false) Long gradeId,
                                    @RequestParam(required = false) Long subjectId, @RequestParam(required = false) Long termId) {
        return offerings.listUnits(languageId, gradeId, subjectId, termId);
    }

    @PostMapping("/units")
    @ResponseStatus(HttpStatus.CREATED)
    public UnitAdminDto createUnit(@Valid @RequestBody UnitRequest r) { return offerings.createUnit(r); }

    @PutMapping("/units/{id}")
    public UnitAdminDto updateUnit(@PathVariable Long id, @Valid @RequestBody UnitRequest r) { return offerings.updateUnit(id, r); }

    @PatchMapping("/units/{id}/status")
    public UnitAdminDto unitStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return offerings.setUnitActive(id, r.active()); }

    @DeleteMapping("/units/{id}")
    public ResponseEntity<Void> deleteUnit(@PathVariable Long id) { offerings.deleteUnit(id); return noContent(); }

    private static ResponseEntity<Void> noContent() { return ResponseEntity.noContent().build(); }
}
