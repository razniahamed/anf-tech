package com.anftech.bookstore.mapper;

import com.anftech.bookstore.dto.AuthDtos.UserDto;
import com.anftech.bookstore.dto.CatalogDtos.ImageDto;
import com.anftech.bookstore.dto.CatalogDtos.LanguageDto;
import com.anftech.bookstore.dto.CatalogDtos.ProductCardDto;
import com.anftech.bookstore.dto.CatalogDtos.ProductDetailDto;
import com.anftech.bookstore.dto.CatalogDtos.Ref;
import com.anftech.bookstore.dto.CatalogDtos.SubjectRef;
import com.anftech.bookstore.dto.CatalogDtos.TypeRef;
import com.anftech.bookstore.dto.CatalogDtos.UnitRef;
import com.anftech.bookstore.dto.OrderDtos.CustomerInfo;
import com.anftech.bookstore.dto.OrderDtos.HistoryDto;
import com.anftech.bookstore.dto.OrderDtos.OrderLineDto;
import com.anftech.bookstore.dto.OrderDtos.OrderSummaryDto;
import com.anftech.bookstore.entity.CustomerOrder;
import com.anftech.bookstore.entity.Language;
import com.anftech.bookstore.entity.OrderItem;
import com.anftech.bookstore.entity.OrderStatusHistory;
import com.anftech.bookstore.entity.Product;
import com.anftech.bookstore.entity.ProductImage;
import com.anftech.bookstore.entity.SubjectOffering;
import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.entity.enums.OrderStatus;
import com.anftech.bookstore.entity.enums.StockStatus;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

/** Entity → DTO conversions (plain static mappers; entities never leave the service layer). */
public final class DtoMapper {

    public static final int MAX_ORDER_QTY = 99;
    private static final Duration STALE_PENDING = Duration.ofDays(3);

    private DtoMapper() {}

    public static String fileUrl(String path) {
        return path == null ? null : "/uploads/" + path;
    }

    public static UserDto user(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRoleCode().name());
    }

    public static LanguageDto language(Language l) {
        return new LanguageDto(l.getId(), l.getName(), l.getNativeName(), l.getSlug(), l.getDescription(), fileUrl(l.getImagePath()));
    }

    public static ImageDto image(ProductImage i) {
        return new ImageDto(i.getId(), fileUrl(i.getFilePath()), i.getAltText(), i.isCover(), i.getDisplayOrder());
    }

    public static String coverUrl(Product p) {
        ProductImage cover = p.getCoverImage();
        return cover == null ? null : fileUrl(cover.getFilePath());
    }

    public static int maxQty(Product p) {
        return Math.max(0, Math.min(p.getStockQuantity(), MAX_ORDER_QTY));
    }

    public static ProductCardDto card(Product p) {
        StockStatus st = p.getStockStatus();
        SubjectOffering o = p.getOffering();
        return new ProductCardDto(p.getId(), p.getSlug(), p.getName(), p.getAuthor(), p.getPrice(),
                p.getShortDescription(), coverUrl(p),
                new TypeRef(p.getProductType().getName(), p.getProductType().getSlug(), p.getProductType().getCategory()),
                st, st == StockStatus.LOW_STOCK ? p.getStockQuantity() : null,
                o.getLanguage().getName(), o.getGrade().getName(), subjectName(o));
    }

    public static ProductDetailDto detail(Product p) {
        StockStatus st = p.getStockStatus();
        SubjectOffering o = p.getOffering();
        List<ImageDto> images = p.getImages().stream().map(DtoMapper::image).toList();
        return new ProductDetailDto(p.getId(), p.getSlug(), p.getName(), p.getAuthor(), p.getPublisher(),
                p.getPrice(), p.getShortDescription(), p.getDescription(), coverUrl(p), images,
                new TypeRef(p.getProductType().getName(), p.getProductType().getSlug(), p.getProductType().getCategory()),
                st, st == StockStatus.LOW_STOCK ? p.getStockQuantity() : null,
                new Ref(o.getLanguage().getName(), o.getLanguage().getSlug()),
                new Ref(o.getGrade().getName(), o.getGrade().getSlug()),
                new SubjectRef(o.getSubject().getName(), o.getLocalName(), o.getSubject().getSlug()),
                p.getTerm() == null ? null : new Ref(p.getTerm().getName(), p.getTerm().getSlug()),
                p.getUnit() == null ? null : new UnitRef(p.getUnit().getUnitNumber(), p.getUnit().getTitle()),
                maxQty(p));
    }

    public static String subjectName(SubjectOffering o) {
        return o.getSubject().getName();
    }

    public static CustomerInfo customer(CustomerOrder o) {
        return new CustomerInfo(o.getCustomerName(), o.getCustomerPhone(), o.getCustomerWhatsapp(), o.getCustomerEmail(),
                o.getAddressLine1(), o.getAddressLine2(), o.getCity(), o.getDistrict());
    }

    public static OrderLineDto line(OrderItem i) {
        return new OrderLineDto(i.getProduct().getId(), i.getProductName(), i.getUnitPrice(), i.getQuantity(),
                i.getLineTotal() != null ? i.getLineTotal() : i.computeLineTotal());
    }

    public static List<OrderLineDto> lines(CustomerOrder o) {
        return o.getItems().stream().map(DtoMapper::line).toList();
    }

    public static OrderSummaryDto summary(CustomerOrder o) {
        boolean stale = o.getStatus() == OrderStatus.PENDING
                && o.getCreatedAt() != null && o.getCreatedAt().isBefore(Instant.now().minus(STALE_PENDING));
        return new OrderSummaryDto(o.getId(), o.getOrderNumber(), o.getCreatedAt(), o.getStatus(), o.getTotalAmount(),
                o.getItemCount(), o.getCustomerName(), o.getCustomerPhone(), o.getDistrict(), stale);
    }

    public static HistoryDto history(OrderStatusHistory h, boolean includeNote) {
        return new HistoryDto(h.getFromStatus(), h.getToStatus(), includeNote ? h.getNote() : null,
                h.getChangedBy() == null ? null : h.getChangedBy().getFullName(), h.getChangedAt());
    }
}
