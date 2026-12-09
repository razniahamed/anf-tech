package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.EnquiryDtos.StudentEnquiryDto;
import com.anftech.bookstore.dto.EnquiryDtos.StudentEnquiryRequest;
import com.anftech.bookstore.dto.EnquiryDtos.Outcome;
import com.anftech.bookstore.dto.EnquiryDtos.StudentEnquiryResult;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.entity.StudentEnquiry;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.repository.StudentEnquiryRepository;
import com.anftech.bookstore.util.PhoneUtils;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.function.Consumer;
import java.util.stream.Collectors;

/** Welcome-popup submissions (public) and the admin "Student Enquiries" list (Requirement 01). */
@Service
public class StudentEnquiryService {

    static final Sort LATEST_FIRST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));

    private final StudentEnquiryRepository repo;

    public StudentEnquiryService(StudentEnquiryRepository repo) {
        this.repo = repo;
    }

    /**
     * Saves the popup details.
     * <ul>
     *   <li>Valid visitor token → updates that visitor's own record (returning visitor).</li>
     *   <li>New WhatsApp number → creates a record and issues a fresh visitor token.</li>
     *   <li>Number already registered and no matching token (new device / cleared browser) → nothing is
     *       changed and no token is issued, so knowing someone's number never reveals or alters their details.</li>
     * </ul>
     * Not wrapped in one transaction on purpose: a unique-index clash from a simultaneous
     * duplicate must not leave a rollback-only transaction behind.
     */
    public StudentEnquiryResult submit(StudentEnquiryRequest req, String visitorToken) {
        String phone = PhoneUtils.normalize(req.whatsappNumber());
        String name = collapse(req.studentName());
        String location = titleCase(collapse(req.location()));

        Optional<StudentEnquiry> own = VisitorTokens.isWellFormed(visitorToken)
                ? repo.findByVisitorTokenHash(VisitorTokens.hash(visitorToken)) : Optional.empty();
        if (own.isPresent()) {
            StudentEnquiry e = own.get();
            if (!phone.equals(e.getWhatsappNumber()) && repo.existsByWhatsappNumber(phone)) throw numberTaken();
            e.setStudentName(name);
            e.setLocation(location);
            e.setWhatsappNumber(phone);
            e.setUpdatedAt(Instant.now());
            try {
                repo.saveAndFlush(e);
            } catch (DataIntegrityViolationException race) {
                throw numberTaken();
            }
            return new StudentEnquiryResult(Outcome.UPDATED, false, "Thank you! Your details have been updated.", visitorToken);
        }

        if (repo.existsByWhatsappNumber(phone)) return alreadyRegistered();
        String token = VisitorTokens.generate();
        StudentEnquiry e = new StudentEnquiry();
        e.setStudentName(name);
        e.setLocation(location);
        e.setWhatsappNumber(phone);
        e.setVisitorTokenHash(VisitorTokens.hash(token));
        try {
            repo.saveAndFlush(e);
        } catch (DataIntegrityViolationException race) {
            // same number submitted twice at the same moment – the unique index kept one row
            return alreadyRegistered();
        }
        return new StudentEnquiryResult(Outcome.CREATED, false, "Thank you! Your details have been saved.", token);
    }

    private static StudentEnquiryResult alreadyRegistered() {
        return new StudentEnquiryResult(Outcome.ALREADY_REGISTERED, true, "Thank you! We already have your details.", null);
    }

    private static ApiException numberTaken() {
        return ApiException.duplicate("This WhatsApp number is already registered. Please use a different number.");
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
    public PageResponse<StudentEnquiryDto> list(String q, String location, int page, int size) {
        PageRequest pr = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), LATEST_FIRST);
        return PageResponse.of(repo.search(blankToNull(q), blankToNull(location), pr), StudentEnquiryService::dto);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
    public List<String> locations() {
        return repo.distinctLocations();
    }

    /** Walks every record, latest first, in pages of 1,000 so large tables never load at once. */
    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
    public void forEachForExport(Consumer<StudentEnquiry> consumer) {
        int page = 0;
        Page<StudentEnquiry> p;
        do {
            p = repo.findAll(PageRequest.of(page++, 1000, LATEST_FIRST));
            p.forEach(consumer);
        } while (p.hasNext());
    }

    // ------------------------------------------------------------------ helpers

    static StudentEnquiryDto dto(StudentEnquiry e) {
        return new StudentEnquiryDto(e.getId(), e.getStudentName(), e.getLocation(), e.getWhatsappNumber(), e.getCreatedAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String collapse(String s) {
        return s.trim().replaceAll("\\s+", " ");
    }

    /** "batticaloa" / "BATTICALOA" → "Batticaloa", so the location filter groups them together. */
    private static String titleCase(String s) {
        return Arrays.stream(s.split(" "))
                .map(w -> w.isEmpty() ? w : w.substring(0, 1).toUpperCase(Locale.ROOT) + w.substring(1).toLowerCase(Locale.ROOT))
                .collect(Collectors.joining(" "));
    }
}
