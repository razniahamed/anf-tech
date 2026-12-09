package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AdminDtos.BulkOfferingRequest;
import com.anftech.bookstore.dto.AdminDtos.BulkOfferingResult;
import com.anftech.bookstore.dto.AdminDtos.IdName;
import com.anftech.bookstore.dto.AdminDtos.OfferingDto;
import com.anftech.bookstore.dto.AdminDtos.OfferingRequest;
import com.anftech.bookstore.dto.AdminDtos.OfferingUpdateRequest;
import com.anftech.bookstore.dto.AdminDtos.UnitAdminDto;
import com.anftech.bookstore.dto.AdminDtos.UnitRequest;
import com.anftech.bookstore.entity.Grade;
import com.anftech.bookstore.entity.Language;
import com.anftech.bookstore.entity.Subject;
import com.anftech.bookstore.entity.SubjectOffering;
import com.anftech.bookstore.entity.Term;
import com.anftech.bookstore.entity.Unit;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.repository.GradeRepository;
import com.anftech.bookstore.repository.LanguageRepository;
import com.anftech.bookstore.repository.ProductRepository;
import com.anftech.bookstore.repository.SubjectOfferingRepository;
import com.anftech.bookstore.repository.SubjectRepository;
import com.anftech.bookstore.repository.TermRepository;
import com.anftech.bookstore.repository.UnitRepository;
import com.anftech.bookstore.util.TextUtils;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;

/** Subject assignments (medium + grade + subject) and their units (06 §6.2–6.3). */
@Service
@PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
public class OfferingAdminService {

    private final SubjectOfferingRepository offerings;
    private final LanguageRepository languages;
    private final GradeRepository grades;
    private final SubjectRepository subjects;
    private final TermRepository terms;
    private final UnitRepository units;
    private final ProductRepository products;

    public OfferingAdminService(SubjectOfferingRepository offerings, LanguageRepository languages, GradeRepository grades,
                                SubjectRepository subjects, TermRepository terms, UnitRepository units,
                                ProductRepository products) {
        this.offerings = offerings;
        this.languages = languages;
        this.grades = grades;
        this.subjects = subjects;
        this.terms = terms;
        this.units = units;
        this.products = products;
    }

    // ================================================================== offerings

    @Transactional(readOnly = true)
    public List<OfferingDto> list(Long languageId, Long gradeId, Long subjectId) {
        return offerings.search(languageId, gradeId, subjectId).stream().map(this::dto).toList();
    }

    @Transactional
    public OfferingDto create(OfferingRequest req) {
        if (offerings.existsByLanguage_IdAndGrade_IdAndSubject_Id(req.languageId(), req.gradeId(), req.subjectId())) {
            throw ApiException.duplicate("This subject is already assigned to that medium and grade.");
        }
        SubjectOffering o = new SubjectOffering();
        o.setLanguage(language(req.languageId()));
        o.setGrade(grade(req.gradeId()));
        o.setSubject(subject(req.subjectId()));
        o.setLocalName(TextUtils.trimToNull(req.localName()));
        o.setDisplayOrder(req.displayOrder() == null ? o.getSubject().getDisplayOrder() : req.displayOrder());
        return dto(offerings.save(o));
    }

    @Transactional
    public BulkOfferingResult bulk(BulkOfferingRequest req) {
        Language l = language(req.languageId());
        int created = 0, skipped = 0;
        for (Long gradeId : new LinkedHashSet<>(req.gradeIds())) {
            Grade g = grade(gradeId);
            for (Long subjectId : new LinkedHashSet<>(req.subjectIds())) {
                if (offerings.existsByLanguage_IdAndGrade_IdAndSubject_Id(l.getId(), g.getId(), subjectId)) {
                    skipped++;
                    continue;
                }
                Subject s = subject(subjectId);
                SubjectOffering o = new SubjectOffering();
                o.setLanguage(l);
                o.setGrade(g);
                o.setSubject(s);
                o.setDisplayOrder(s.getDisplayOrder());
                offerings.save(o);
                created++;
            }
        }
        return new BulkOfferingResult(created, skipped);
    }

    @Transactional
    public OfferingDto update(Long id, OfferingUpdateRequest req) {
        SubjectOffering o = offering(id);
        o.setLocalName(TextUtils.trimToNull(req.localName()));
        if (req.displayOrder() != null) o.setDisplayOrder(req.displayOrder());
        return dto(o);
    }

    @Transactional
    public OfferingDto setActive(Long id, boolean active) {
        SubjectOffering o = offering(id);
        o.setActive(active);
        return dto(o);
    }

    @Transactional
    public void delete(Long id) {
        SubjectOffering o = offering(id);
        long u = units.countByOffering_Id(id), p = products.countByOffering_Id(id);
        if (u + p > 0) {
            throw ApiException.inUse("This assignment has " + u + " unit(s) and " + p + " product(s). Deactivate it instead.");
        }
        offerings.delete(o);
    }

    // ================================================================== units

    @Transactional(readOnly = true)
    public List<UnitAdminDto> listUnits(Long languageId, Long gradeId, Long subjectId, Long termId) {
        return units.search(languageId, gradeId, subjectId, termId).stream().map(this::unitDto).toList();
    }

    @Transactional
    public UnitAdminDto createUnit(UnitRequest req) {
        SubjectOffering o = offeringFor(req.languageId(), req.gradeId(), req.subjectId());
        Term t = term(req.termId());
        if (units.existsByOffering_IdAndTerm_IdAndUnitNumber(o.getId(), t.getId(), req.unitNumber())) {
            throw ApiException.duplicate("Unit " + req.unitNumber() + " already exists for this subject and term.");
        }
        Unit u = new Unit();
        u.setOffering(o);
        u.setTerm(t);
        applyUnit(u, req);
        return unitDto(units.save(u));
    }

    @Transactional
    public UnitAdminDto updateUnit(Long id, UnitRequest req) {
        Unit u = unit(id);
        SubjectOffering o = offeringFor(req.languageId(), req.gradeId(), req.subjectId());
        Term t = term(req.termId());
        boolean scopeChanged = !o.getId().equals(u.getOffering().getId()) || !t.getId().equals(u.getTerm().getId());
        if (scopeChanged && products.countByUnit_Id(id) > 0) {
            throw ApiException.businessRule("This unit has products, so its subject or term can't be changed.");
        }
        if (units.existsByOffering_IdAndTerm_IdAndUnitNumberAndIdNot(o.getId(), t.getId(), req.unitNumber(), id)) {
            throw ApiException.duplicate("Unit " + req.unitNumber() + " already exists for this subject and term.");
        }
        u.setOffering(o);
        u.setTerm(t);
        applyUnit(u, req);
        return unitDto(u);
    }

    @Transactional
    public UnitAdminDto setUnitActive(Long id, boolean active) {
        Unit u = unit(id);
        u.setActive(active);
        return unitDto(u);
    }

    @Transactional
    public void deleteUnit(Long id) {
        Unit u = unit(id);
        long used = products.countByUnit_Id(id);
        if (used > 0) throw ApiException.inUse("This unit has " + used + " product(s). Deactivate it instead.");
        units.delete(u);
    }

    // ================================================================== helpers

    private void applyUnit(Unit u, UnitRequest req) {
        u.setUnitNumber(req.unitNumber());
        u.setTitle(req.title().trim());
        u.setDescription(TextUtils.plain(req.description()));
        u.setDisplayOrder(req.displayOrder() == null ? req.unitNumber() : req.displayOrder());
        if (req.active() != null) u.setActive(req.active());
    }

    SubjectOffering offeringFor(Long languageId, Long gradeId, Long subjectId) {
        return offerings.findByLanguage_IdAndGrade_IdAndSubject_Id(languageId, gradeId, subjectId)
                .orElseThrow(() -> ApiException.businessRule("This subject is not assigned to the chosen medium and grade."));
    }

    private SubjectOffering offering(Long id) { return offerings.findById(id).orElseThrow(() -> ApiException.notFound("Subject assignment")); }
    private Language language(Long id) { return languages.findById(id).orElseThrow(() -> ApiException.notFound("Medium")); }
    private Grade grade(Long id) { return grades.findById(id).orElseThrow(() -> ApiException.notFound("Grade")); }
    private Subject subject(Long id) { return subjects.findById(id).orElseThrow(() -> ApiException.notFound("Subject")); }
    private Term term(Long id) { return terms.findById(id).orElseThrow(() -> ApiException.notFound("Term")); }
    private Unit unit(Long id) { return units.findById(id).orElseThrow(() -> ApiException.notFound("Unit")); }

    private OfferingDto dto(SubjectOffering o) {
        return new OfferingDto(o.getId(),
                new IdName(o.getLanguage().getId(), o.getLanguage().getName(), o.getLanguage().getSlug()),
                new IdName(o.getGrade().getId(), o.getGrade().getName(), o.getGrade().getSlug()),
                new IdName(o.getSubject().getId(), o.getSubject().getName(), o.getSubject().getSlug()),
                o.getLocalName(), o.getDisplayOrder(), o.isActive(),
                units.countByOffering_Id(o.getId()), products.countByOffering_Id(o.getId()));
    }

    private UnitAdminDto unitDto(Unit u) {
        SubjectOffering o = u.getOffering();
        return new UnitAdminDto(u.getId(),
                new IdName(o.getLanguage().getId(), o.getLanguage().getName(), o.getLanguage().getSlug()),
                new IdName(o.getGrade().getId(), o.getGrade().getName(), o.getGrade().getSlug()),
                new IdName(o.getSubject().getId(), o.getSubject().getName(), o.getSubject().getSlug()),
                new IdName(u.getTerm().getId(), u.getTerm().getName(), u.getTerm().getSlug()),
                u.getUnitNumber(), u.getTitle(), u.getDescription(), u.getDisplayOrder(), u.isActive(),
                products.countByUnit_Id(u.getId()));
    }
}
