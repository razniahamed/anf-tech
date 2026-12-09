package com.anftech.bookstore.dto;

import com.anftech.bookstore.entity.enums.OrderStatus;
import com.anftech.bookstore.validator.District;
import com.anftech.bookstore.validator.SriLankanPhone;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Order requests/responses (06 §5, §6.6). */
public final class OrderDtos {

    private OrderDtos() {}

    public record CustomerInfo(
            @NotBlank(message = "Enter your full name.") @Size(min = 2, max = 120) String fullName,
            @NotBlank(message = "Enter your mobile number.") @SriLankanPhone String phone,
            @SriLankanPhone String whatsappNumber,
            @Email(message = "Enter a valid email.") @Size(max = 160) String email,
            @NotBlank(message = "Enter your address.") @Size(max = 200) String addressLine1,
            @Size(max = 200) String addressLine2,
            @NotBlank(message = "Enter your city.") @Size(max = 100) String city,
            @NotBlank(message = "Choose your district.") @District String district) {}

    public record PlaceOrderRequest(
            @NotNull @Valid CustomerInfo customer,
            @Size(max = 500) String note,
            @NotEmpty(message = "Your cart is empty.") @Size(max = 50) List<CartDtos.@Valid CartLine> items,
            Boolean saveAsDefaultAddress) {}

    public record OrderLineDto(Long productId, String productName, BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {}

    public record WhatsAppLink(String url, String message) {}

    public record PlacedOrderDto(String orderNumber, OrderStatus status, Instant createdAt, CustomerInfo customer,
                                 List<OrderLineDto> items, BigDecimal totalAmount, String deliveryNote,
                                 WhatsAppLink whatsapp, String shopPhone) {}

    public record OrderSummaryDto(Long id, String orderNumber, Instant createdAt, OrderStatus status,
                                  BigDecimal totalAmount, int itemCount, String customerName, String customerPhone,
                                  String district, boolean stale) {}

    public record HistoryDto(OrderStatus fromStatus, OrderStatus toStatus, String note, String changedBy, Instant changedAt) {}

    public record MyOrderDetailDto(String orderNumber, Instant createdAt, OrderStatus status, CustomerInfo customer,
                                   String note, List<OrderLineDto> items, BigDecimal totalAmount, List<HistoryDto> history) {}

    public record AdminOrderDetailDto(Long id, String orderNumber, Instant createdAt, OrderStatus status, long version,
                                      CustomerInfo customer, String customerNote, String adminNote,
                                      Long userId, String userEmail, boolean stockDeducted,
                                      List<OrderLineDto> items, BigDecimal totalAmount, List<HistoryDto> history,
                                      List<OrderStatus> allowedNext, String customerWhatsappUrl) {}

    public record StatusChangeRequest(@NotNull OrderStatus status, @Size(max = 500) String note, Long version) {}

    public record AdminNoteRequest(@Size(max = 5000) String adminNote) {}
}
