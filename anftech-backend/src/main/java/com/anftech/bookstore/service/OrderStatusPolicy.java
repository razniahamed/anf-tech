package com.anftech.bookstore.service;

import com.anftech.bookstore.entity.enums.OrderStatus;

import java.util.Arrays;
import java.util.List;

/**
 * Allowed order transitions (05 §7): forward moves (skips allowed), any non-final status → CANCELLED,
 * no backward moves, DELIVERED and CANCELLED are final.
 */
public final class OrderStatusPolicy {

    private OrderStatusPolicy() {}

    public static boolean canMove(OrderStatus from, OrderStatus to) {
        if (from == to || from.isFinal()) return false;
        if (to == OrderStatus.CANCELLED) return true;
        return to.ordinal() > from.ordinal();
    }

    public static List<OrderStatus> allowedNext(OrderStatus from) {
        return Arrays.stream(OrderStatus.values()).filter(to -> canMove(from, to)).toList();
    }

    /** Stock is deducted once, when the order first reaches CONFIRMED or a later status. */
    public static boolean needsDeduction(boolean alreadyDeducted, OrderStatus to) {
        return !alreadyDeducted && to.requiresStockDeducted();
    }

    /** Cancelling an order whose stock was deducted puts the stock back. */
    public static boolean needsRestore(boolean alreadyDeducted, OrderStatus to) {
        return alreadyDeducted && to == OrderStatus.CANCELLED;
    }
}
