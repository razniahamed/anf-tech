package com.anftech.bookstore.dto;

import com.anftech.bookstore.entity.enums.InventoryTransactionType;
import com.anftech.bookstore.entity.enums.ProductCategory;
import com.anftech.bookstore.entity.enums.RoleCode;
import com.anftech.bookstore.entity.enums.StockStatus;
import com.anftech.bookstore.validator.SriLankanPhone;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Admin API requests/responses (06 §6). */
public final class AdminDtos {

    private AdminDtos() {}

    public static final String SLUG_REGEX = "^$|^[a-z0-9]+(-[a-z0-9]+)*$";

    // ---------- common ----------
    public record StatusRequest(@NotNull Boolean active) {}

    public record FeaturedRequest(@NotNull Boolean featured) {}

    public record ReorderItem(@NotNull Long id, @NotNull @Min(0) @Max(9999) Integer displayOrder) {}

    // ---------- taxonomy ----------
    public record TaxonomyRequest(
            @NotBlank @Size(min = 2, max = 100) String name,
            @Size(max = 60) String nativeName,
            @Size(max = 120) @Pattern(regexp = SLUG_REGEX, message = "Use lowercase letters, numbers and dashes.") String slug,
            @Size(max = 255) String description,
            Boolean popular,
            @Min(0) @Max(9999) Integer displayOrder,
            Boolean active) {}

    public record TaxonomyItemDto(Long id, String name, String nativeName, String slug, String description,
                                  String imageUrl, Boolean popular, int displayOrder, boolean active, long usageCount) {}

    public record ProductTypeRequest(
            @NotBlank @Size(min = 2, max = 80) String name,
            @Size(max = 80) @Pattern(regexp = SLUG_REGEX) String slug,
            @NotNull ProductCategory category,
            @Min(0) @Max(9999) Integer displayOrder,
            Boolean active) {}

    public record ProductTypeAdminDto(Long id, String code, String name, String slug, ProductCategory category,
                                      int displayOrder, boolean active, long usageCount) {}

    // ---------- offerings ----------
    public record IdName(Long id, String name, String slug) {}

    public record OfferingRequest(@NotNull Long languageId, @NotNull Long gradeId, @NotNull Long subjectId,
                                  @Size(max = 100) String localName, @Min(0) @Max(9999) Integer displayOrder) {}

    public record OfferingUpdateRequest(@Size(max = 100) String localName, @Min(0) @Max(9999) Integer displayOrder) {}

    public record BulkOfferingRequest(@NotNull Long languageId, @NotEmpty List<Long> gradeIds, @NotEmpty List<Long> subjectIds) {}

    public record BulkOfferingResult(int created, int skippedExisting) {}

    public record OfferingDto(Long id, IdName language, IdName grade, IdName subject, String localName,
                              int displayOrder, boolean active, long unitCount, long productCount) {}

    // ---------- units ----------
    public record UnitRequest(@NotNull Long languageId, @NotNull Long gradeId, @NotNull Long subjectId, @NotNull Long termId,
                              @NotNull @Min(1) @Max(999) Integer unitNumber,
                              @NotBlank @Size(max = 150) String title,
                              @Size(max = 500) String description,
                              @Min(0) @Max(9999) Integer displayOrder, Boolean active) {}

    public record UnitAdminDto(Long id, IdName language, IdName grade, IdName subject, IdName term,
                               int unitNumber, String title, String description, int displayOrder,
                               boolean active, long usageCount) {}

    // ---------- products ----------
    public record ProductRequest(
            @NotNull Long productTypeId,
            @NotNull Long languageId, @NotNull Long gradeId, @NotNull Long subjectId,
            Long termId, Long unitId,
            @NotBlank @Size(min = 3, max = 200) String name,
            @Size(max = 220) @Pattern(regexp = SLUG_REGEX, message = "Use lowercase letters, numbers and dashes.") String slug,
            @Size(max = 150) String author, @Size(max = 150) String publisher,
            @Size(max = 300) String shortDescription, @Size(max = 5000) String description,
            @NotNull @DecimalMin("0.00") @DecimalMax("999999.99") @Digits(integer = 6, fraction = 2) BigDecimal price,
            @Min(0) @Max(100000) Integer initialStock,
            @Min(0) @Max(100000) Integer lowStockThreshold,
            Boolean active, Boolean featured,
            Long version) {}

    public record ProductListItem(Long id, String slug, String name, String typeName, String languageName,
                                  String gradeName, String subjectName, String termName, String unitTitle,
                                  BigDecimal price, int stockQuantity, int lowStockThreshold, StockStatus stockStatus,
                                  boolean active, boolean featured, String coverImageUrl, Instant updatedAt) {}

    public record ProductAdminDetail(Long id, String slug, String name, Long productTypeId,
                                     Long languageId, Long gradeId, Long subjectId, Long termId, Long unitId,
                                     String author, String publisher, String shortDescription, String description,
                                     BigDecimal price, int stockQuantity, int lowStockThreshold,
                                     boolean active, boolean featured, long version,
                                     List<CatalogDtos.ImageDto> images) {}

    public record CreatedRef(Long id, String slug) {}

    public record ImageOrderItem(@NotNull Long imageId, @NotNull Integer displayOrder) {}

    public record AltTextRequest(@Size(max = 200) String altText) {}

    // ---------- inventory ----------
    public record InventoryItem(Long productId, String name, String languageName, String gradeName, String subjectName,
                                String typeName, int stockQuantity, int lowStockThreshold, StockStatus status,
                                Instant updatedAt) {}

    public record StockAdjustmentRequest(@NotNull InventoryTransactionType type,
                                         @NotNull @Min(-100000) @Max(100000) Integer quantityChange,
                                         @Size(max = 500) String note) {}

    public record ThresholdRequest(@NotNull @Min(0) @Max(100000) Integer lowStockThreshold) {}

    public record StockDto(int stockQuantity, StockStatus status) {}

    public record InventoryTxDto(Long id, InventoryTransactionType type, int quantityChange, int quantityAfter,
                                 String orderNumber, Long orderId, String note, String createdBy, Instant createdAt) {}

    // ---------- dashboard ----------
    public record DashboardSummary(long totalProducts, long totalBooks, long totalPapers, long totalOrders,
                                   long pendingOrders, long completedOrders, long totalCustomers,
                                   long lowStockProducts, long outOfStockProducts) {}

    public record DayPoint(LocalDate date, long count, BigDecimal amount) {}

    public record StatusCount(String status, long count) {}

    public record TopProduct(Long productId, String name, long quantity) {}

    public record DashboardCharts(List<DayPoint> ordersPerDay, List<StatusCount> ordersByStatus, List<TopProduct> topProducts) {}

    public record Attention(List<OrderDtos.OrderSummaryDto> stalePendingOrders, List<InventoryItem> lowStock) {}

    // ---------- customers & admins ----------
    public record CustomerListItem(Long id, String fullName, String email, String phone, long orderCount,
                                   BigDecimal totalSpent, Instant createdAt, boolean active) {}

    public record CustomerDetail(Long id, String fullName, String email, String phone, boolean active,
                                 Instant createdAt, Instant lastLoginAt, AccountDtos.AddressDto defaultAddress,
                                 long orderCount, BigDecimal totalSpent) {}

    public record AdminUserDto(Long id, String fullName, String email, String phone, RoleCode role,
                               boolean active, Instant lastLoginAt, Instant createdAt) {}

    public record AdminUserCreateRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 160) String email,
            @SriLankanPhone String phone,
            @NotNull RoleCode role,
            @NotBlank @Pattern(regexp = AuthDtos.PASSWORD_REGEX, message = AuthDtos.PASSWORD_MESSAGE) String password) {}

    public record AdminUserUpdateRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @SriLankanPhone String phone,
            RoleCode role) {}

    // ---------- settings ----------
    public record SettingDto(String key, String value, String type, String group, boolean isPublic) {}
}
