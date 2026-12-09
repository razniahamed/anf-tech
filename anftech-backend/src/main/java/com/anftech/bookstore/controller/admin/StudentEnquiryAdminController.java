package com.anftech.bookstore.controller.admin;

import com.anftech.bookstore.dto.EnquiryDtos.StudentEnquiryDto;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.service.StudentEnquiryExcelExporter;
import com.anftech.bookstore.service.StudentEnquiryService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

/** Admin → Student Enquiries: list, search, location filter, Excel export (STAFF + SUPER_ADMIN). */
@RestController
@RequestMapping("/api/admin/student-enquiries")
public class StudentEnquiryAdminController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final StudentEnquiryService service;
    private final StudentEnquiryExcelExporter exporter;

    public StudentEnquiryAdminController(StudentEnquiryService service, StudentEnquiryExcelExporter exporter) {
        this.service = service;
        this.exporter = exporter;
    }

    @GetMapping
    public PageResponse<StudentEnquiryDto> list(@RequestParam(required = false) String q,
                                                @RequestParam(required = false) String location,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        return service.list(q, location, page, size);
    }

    @GetMapping("/locations")
    public List<String> locations() { return service.locations(); }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export() {
        byte[] file = exporter.export();
        String name = "anftech-student-enquiries-" + LocalDate.now(ZoneId.of("Asia/Colombo")) + ".xlsx";
        return ResponseEntity.ok()
                .contentType(XLSX)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(file);
    }
}
