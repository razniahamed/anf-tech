package com.anftech.bookstore.controller.pub;

import com.anftech.bookstore.dto.EnquiryDtos.Outcome;
import com.anftech.bookstore.dto.EnquiryDtos.StudentEnquiryRequest;
import com.anftech.bookstore.dto.EnquiryDtos.StudentEnquiryResult;
import com.anftech.bookstore.service.StudentEnquiryService;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public endpoints behind the welcome popup. Rate-limited per IP in {@code RateLimitFilter}.
 * The visitor token travels in the {@value #TOKEN_HEADER} header (never in the URL, so it is not logged).
 */
@RestController
@RequestMapping("/api/student-enquiries")
public class StudentEnquiryController {

    public static final String TOKEN_HEADER = "X-Visitor-Token";

    private final StudentEnquiryService service;

    public StudentEnquiryController(StudentEnquiryService service) {
        this.service = service;
    }

    /** 201 when created, 200 when updated or the WhatsApp number was already registered. */
    @PostMapping
    public ResponseEntity<StudentEnquiryResult> submit(@Valid @RequestBody StudentEnquiryRequest req,
                                                       @RequestHeader(value = TOKEN_HEADER, required = false) String token) {
        StudentEnquiryResult r = service.submit(req, token);
        return ResponseEntity.status(r.outcome() == Outcome.CREATED ? HttpStatus.CREATED : HttpStatus.OK)
                .cacheControl(CacheControl.noStore())
                .body(r);
    }
}
