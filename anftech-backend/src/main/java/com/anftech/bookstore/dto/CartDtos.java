package com.anftech.bookstore.dto;

import com.anftech.bookstore.entity.enums.StockStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/** Cart requests/responses (06 §4). */
public final class CartDtos {

    private CartDtos() {}

    /**
     * @param knownPrice optional: the price the browser last showed, used only to warn "price changed".
     *                   It is never used to price an order.
     */
    public record CartLine(@NotNull Long productId, @NotNull @Min(1) @Max(99) Integer quantity, BigDecimal knownPrice) {}

    public record CartLinesRequest(@NotNull @Size(max = 50) List<@Valid CartLine> items) {}

    public record QuantityRequest(@NotNull @Min(1) @Max(99) Integer quantity) {}

    public record CartItemDto(Long itemId, Long productId, String slug, String name, String coverImageUrl,
                              BigDecimal unitPrice, int quantity, BigDecimal lineTotal,
                              StockStatus availability, int maxQuantity) {}

    public record CartWarning(Long productId, String type, String message) {}

    public record CartDto(List<CartItemDto> items, int itemCount, BigDecimal total, List<CartWarning> warnings) {}
}
