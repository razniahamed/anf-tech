package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AdminDtos.Attention;
import com.anftech.bookstore.dto.AdminDtos.DashboardCharts;
import com.anftech.bookstore.dto.AdminDtos.DashboardSummary;
import com.anftech.bookstore.dto.AdminDtos.DayPoint;
import com.anftech.bookstore.dto.AdminDtos.StatusCount;
import com.anftech.bookstore.dto.AdminDtos.TopProduct;
import com.anftech.bookstore.dto.OrderDtos.OrderSummaryDto;
import com.anftech.bookstore.entity.CustomerOrder;
import com.anftech.bookstore.entity.enums.OrderStatus;
import com.anftech.bookstore.entity.enums.ProductCategory;
import com.anftech.bookstore.entity.enums.RoleCode;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.OrderRepository;
import com.anftech.bookstore.repository.ProductRepository;
import com.anftech.bookstore.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");

    private final ProductRepository products;
    private final OrderRepository orders;
    private final UserRepository users;

    public DashboardService(ProductRepository products, OrderRepository orders, UserRepository users) {
        this.products = products;
        this.orders = orders;
        this.users = users;
    }

    public DashboardSummary summary() {
        return new DashboardSummary(
                products.countByDeletedAtIsNull(),
                products.countByDeletedAtIsNullAndProductType_Category(ProductCategory.BOOK),
                products.countByDeletedAtIsNullAndProductType_Category(ProductCategory.PAPER),
                orders.count(),
                orders.countByStatus(OrderStatus.PENDING),
                orders.countByStatus(OrderStatus.DELIVERED),
                users.countByRole_Code(RoleCode.CUSTOMER),
                products.countLowStock(),
                products.countOutOfStock());
    }

    public DashboardCharts charts(int days) {
        int d = Math.max(7, Math.min(days, 180));
        LocalDate today = LocalDate.now(COLOMBO);
        LocalDate start = today.minusDays(d - 1L);
        Map<LocalDate, long[]> counts = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal> amounts = new LinkedHashMap<>();
        for (LocalDate x = start; !x.isAfter(today); x = x.plusDays(1)) {
            counts.put(x, new long[]{0});
            amounts.put(x, BigDecimal.ZERO);
        }
        for (CustomerOrder o : orders.findByCreatedAtGreaterThanEqual(start.atStartOfDay(COLOMBO).toInstant())) {
            LocalDate day = o.getCreatedAt().atZone(COLOMBO).toLocalDate();
            if (!counts.containsKey(day)) continue;
            counts.get(day)[0]++;
            if (o.getStatus() != OrderStatus.CANCELLED) amounts.merge(day, o.getTotalAmount(), BigDecimal::add);
        }
        List<DayPoint> perDay = new ArrayList<>();
        counts.forEach((day, c) -> perDay.add(new DayPoint(day, c[0], amounts.get(day))));

        Map<String, Long> byStatus = new LinkedHashMap<>();
        Arrays.stream(OrderStatus.values()).forEach(s -> byStatus.put(s.name(), 0L));
        for (Object[] row : orders.countGroupedByStatus()) byStatus.put(((OrderStatus) row[0]).name(), (Long) row[1]);
        List<StatusCount> statuses = byStatus.entrySet().stream().map(e -> new StatusCount(e.getKey(), e.getValue())).toList();

        List<TopProduct> top = orders.topProducts(PageRequest.of(0, 5)).stream()
                .map(r -> new TopProduct((Long) r[0], (String) r[1], ((Number) r[2]).longValue())).toList();
        return new DashboardCharts(perDay, statuses, top);
    }

    public List<OrderSummaryDto> recent(int limit) {
        return orders.findTop10ByOrderByCreatedAtDesc().stream().limit(Math.min(limit, 10)).map(DtoMapper::summary).toList();
    }

    public Attention attention() {
        Instant threeDaysAgo = Instant.now().minus(Duration.ofDays(3));
        List<OrderSummaryDto> stale = orders.findByStatusAndCreatedAtBeforeOrderByCreatedAtAsc(OrderStatus.PENDING, threeDaysAgo)
                .stream().limit(20).map(DtoMapper::summary).toList();
        var low = products.findLowOrOutOfStock(PageRequest.of(0, 20)).stream().map(InventoryService::item).toList();
        return new Attention(stale, low);
    }
}
