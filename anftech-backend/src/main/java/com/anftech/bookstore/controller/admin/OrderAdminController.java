package com.anftech.bookstore.controller.admin;

import com.anftech.bookstore.dto.AdminDtos.Attention;
import com.anftech.bookstore.dto.AdminDtos.DashboardCharts;
import com.anftech.bookstore.dto.AdminDtos.DashboardSummary;
import com.anftech.bookstore.dto.OrderDtos.AdminNoteRequest;
import com.anftech.bookstore.dto.OrderDtos.AdminOrderDetailDto;
import com.anftech.bookstore.dto.OrderDtos.OrderSummaryDto;
import com.anftech.bookstore.dto.OrderDtos.StatusChangeRequest;
import com.anftech.bookstore.dto.OrderDtos.WhatsAppLink;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.entity.enums.OrderStatus;
import com.anftech.bookstore.service.DashboardService;
import com.anftech.bookstore.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/** Dashboard and order processing (06 §6.1, §6.6). */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
public class OrderAdminController {

    private final OrderService orders;
    private final DashboardService dashboard;

    public OrderAdminController(OrderService orders, DashboardService dashboard) {
        this.orders = orders;
        this.dashboard = dashboard;
    }

    @GetMapping("/dashboard/summary")
    public DashboardSummary summary() { return dashboard.summary(); }

    @GetMapping("/dashboard/charts")
    public DashboardCharts charts(@RequestParam(defaultValue = "30") int days) { return dashboard.charts(days); }

    @GetMapping("/dashboard/recent-orders")
    public List<OrderSummaryDto> recent(@RequestParam(defaultValue = "10") int limit) { return dashboard.recent(limit); }

    @GetMapping("/dashboard/attention")
    public Attention attention() { return dashboard.attention(); }

    @GetMapping("/orders")
    public PageResponse<OrderSummaryDto> list(@RequestParam(required = false) String q,
                                              @RequestParam(required = false) List<OrderStatus> status,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int size,
                                              @RequestParam(required = false) String sort) {
        return orders.search(q, status, from, to, page, size, sort);
    }

    @GetMapping("/orders/{id}")
    public AdminOrderDetailDto get(@PathVariable Long id) { return orders.adminDetail(id); }

    @PatchMapping("/orders/{id}/status")
    public AdminOrderDetailDto status(@PathVariable Long id, @Valid @RequestBody StatusChangeRequest r) { return orders.changeStatus(id, r); }

    @PatchMapping("/orders/{id}/admin-note")
    public AdminOrderDetailDto note(@PathVariable Long id, @Valid @RequestBody AdminNoteRequest r) { return orders.updateAdminNote(id, r.adminNote()); }

    @GetMapping("/orders/{id}/whatsapp-message")
    public WhatsAppLink whatsapp(@PathVariable Long id) { return orders.regenerateMessage(id); }
}
